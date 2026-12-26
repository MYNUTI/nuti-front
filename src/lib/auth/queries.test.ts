import {
  MutationObserver,
  QueryClient,
  type MutationObserverOptions,
} from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "@/lib/api/client";
import { IDENTITY_COOKIES } from "@/lib/api/identity";
import { consentItemKeys } from "@/lib/consent/keys";
import {
  DEVICE_GOAL_COOKIE,
  GOAL_PENDING_COOKIE,
} from "@/lib/goal/device-cookie";
import {
  readPendingSignup,
  readSignedIn,
  savePendingSignup,
  saveSignedIn,
} from "@/lib/auth/progress";
import { authMutations } from "@/lib/auth/queries";
import { metaKeys } from "@/lib/me/keys";
import { onboardingKeys } from "@/lib/onboarding/keys";
import { savedKeys } from "@/lib/saved/keys";
import { searchKeys } from "@/lib/search/keys";
import {
  stubBroadcastChannel,
  stubDocumentCookie,
  stubWebLocks,
} from "@/test/browser";
import { captureEvents } from "@/test/events";
import { failure, jwtExpiringIn, mockAdapter, success } from "@/test/http";

const originalAdapter = api.defaults.adapter;

function run<TData, TVariables>(
  options: MutationObserverOptions<TData, Error, TVariables>,
  queryClient: QueryClient,
  variables: TVariables,
) {
  return new MutationObserver(queryClient, options).mutate(variables);
}

describe("authMutations", () => {
  let queryClient: QueryClient;
  let channel: ReturnType<typeof stubBroadcastChannel>;

  beforeEach(() => {
    stubWebLocks();
    channel = stubBroadcastChannel();
    queryClient = new QueryClient();
    queryClient.setQueryData(savedKeys.list("WEIGHT_LOSS"), {
      pages: [],
      pageParams: [],
    });
    queryClient.setQueryData(onboardingKeys.bootstrap(), { isLoggedIn: true });
    queryClient.setQueryData(metaKeys.policies(), { privacy: null });
    queryClient.setQueryData(searchKeys.popularKeywords(), {
      basedAt: null,
      keywords: [],
    });
  });
  afterEach(() => {
    api.defaults.adapter = originalAdapter;
    vi.unstubAllGlobals();
  });

  function reply(handler: Parameters<typeof mockAdapter>[0]) {
    const mock = mockAdapter(handler);
    api.defaults.adapter = mock.adapter;
    return mock;
  }

  it("로그인은 익명 ID를 보내 병합하고, 토큰을 저장한 뒤 사용자 조회를 다시 부른다. 익명 ID는 그대로 둔다", async () => {
    const cookies = stubDocumentCookie({
      [IDENTITY_COOKIES.anonymousId]: "anon-1",
    });
    const accessToken = jwtExpiringIn(600_000);
    const { requests } = reply(() =>
      success({
        accessToken,
        refreshToken: "refresh-1",
        newUser: false,
        mergedRecordCount: 3,
      }),
    );

    await expect(
      run(authMutations.login(queryClient), queryClient, {
        provider: "KAKAO",
        code: "code-1",
      }),
    ).resolves.toMatchObject({
      status: "SIGNED_IN",
      mergedRecordCount: 3,
      user: null,
    });

    expect(requests[0]).toMatchObject({ method: "post", url: "/auth/oauth" });
    expect(requests[0].headers.get("X-Anonymous-Id")).toBe("anon-1");
    expect(cookies.get(IDENTITY_COOKIES.accessToken)).toBe(accessToken);
    expect(cookies.get(IDENTITY_COOKIES.refreshToken)).toBe("refresh-1");
    // 서버가 병합에 실패하면 다음 로그인 때 같은 익명 ID로 다시 옮긴다
    expect(cookies.get(IDENTITY_COOKIES.anonymousId)).toBe("anon-1");
    expect(
      queryClient.getQueryState(savedKeys.list("WEIGHT_LOSS"))?.isInvalidated,
    ).toBe(true);
    expect(queryClient.getQueryState(metaKeys.policies())?.isInvalidated).toBe(
      false,
    );
    expect(channel.posted).toEqual([{ name: "nuti-session", data: "login" }]);
  });

  it("로그인 뒤 계정에 저장한 목표가 있으면 기기 목표를 맞춘다", async () => {
    const cookies = stubDocumentCookie({ [DEVICE_GOAL_COOKIE]: "WEIGHT_LOSS" });
    reply(() =>
      success({
        accessToken: jwtExpiringIn(600_000),
        refreshToken: "refresh-1",
        newUser: false,
        goal: "MUSCLE_GAIN",
        label: "근육 증가",
        appliedAt: "2026-11-20T10:00:00",
      }),
    );

    await run(authMutations.login(queryClient), queryClient, {
      provider: "KAKAO",
      code: "code-1",
    });
    expect(cookies.get(DEVICE_GOAL_COOKIE)).toBe("MUSCLE_GAIN");
  });

  it("로그인 뒤 계정 목표를 못 받아도 로그인은 끝나고 기기 목표를 그대로 둔다", async () => {
    const cookies = stubDocumentCookie({ [DEVICE_GOAL_COOKIE]: "WEIGHT_LOSS" });
    const accessToken = jwtExpiringIn(600_000);
    reply((config) =>
      config.url === "/auth/oauth"
        ? success({ accessToken, refreshToken: "refresh-1", newUser: false })
        : failure(503, "INTERNAL_SERVER_ERROR"),
    );

    await expect(
      run(authMutations.login(queryClient), queryClient, {
        provider: "KAKAO",
        code: "code-1",
      }),
    ).resolves.toMatchObject({ newUser: false });
    expect(cookies.get(IDENTITY_COOKIES.accessToken)).toBe(accessToken);
    expect(cookies.get(DEVICE_GOAL_COOKIE)).toBe("WEIGHT_LOSS");
  });

  it("처음 로그인이면 토큰을 저장하지 않고 가입 토큰을 돌려주며, 로그인 처리(방송·무효화)를 하지 않는다", async () => {
    const cookies = stubDocumentCookie({
      [IDENTITY_COOKIES.anonymousId]: "anon-1",
    });
    reply(() =>
      success({
        signupRequired: true,
        signupToken: "signup-1",
        signupProfile: { provider: "KAKAO", email: null, nickname: "누티" },
        accessToken: null,
        refreshToken: null,
        newUser: false,
      }),
    );

    await expect(
      run(authMutations.login(queryClient), queryClient, {
        provider: "KAKAO",
        code: "code-1",
      }),
    ).resolves.toMatchObject({
      status: "SIGNUP_REQUIRED",
      signupToken: "signup-1",
    });
    expect(cookies.get(IDENTITY_COOKIES.accessToken)).toBeUndefined();
    expect(cookies.get(IDENTITY_COOKIES.anonymousId)).toBe("anon-1");
    expect(
      queryClient.getQueryState(savedKeys.list("WEIGHT_LOSS"))?.isInvalidated,
    ).toBe(false);
    expect(channel.posted).toEqual([]);
  });

  it("가입은 기기 목표를 함께 보내고 토큰을 저장한 뒤 로그인처럼 마무리한다", async () => {
    const cookies = stubDocumentCookie({
      [IDENTITY_COOKIES.anonymousId]: "anon-1",
      [DEVICE_GOAL_COOKIE]: "MUSCLE_GAIN",
    });
    const accessToken = jwtExpiringIn(600_000);
    const { requests } = reply((config) =>
      config.url === "/auth/signup"
        ? success({
            accessToken,
            refreshToken: "refresh-1",
            newUser: true,
            mergedRecordCount: 0,
          })
        : failure(503, "INTERNAL_SERVER_ERROR"),
    );

    await expect(
      run(authMutations.signup(queryClient), queryClient, {
        signupToken: "signup-1",
        agreements: {
          AGE_14: true,
          TERMS: true,
          PRIVACY: true,
        },
        termsVersion: "2026-11",
        privacyVersion: "2026-11",
      }),
    ).resolves.toMatchObject({ status: "SIGNED_IN", newUser: true });

    expect(requests[0]).toMatchObject({ method: "post", url: "/auth/signup" });
    expect(JSON.parse(requests[0].data as string)).toEqual({
      signupToken: "signup-1",
      agreements: {
        AGE_14: true,
        TERMS: true,
        PRIVACY: true,
      },
      termsVersion: "2026-11",
      privacyVersion: "2026-11",
      goal: "MUSCLE_GAIN",
    });
    expect(cookies.get(IDENTITY_COOKIES.accessToken)).toBe(accessToken);
    expect(
      queryClient.getQueryState(savedKeys.list("WEIGHT_LOSS"))?.isInvalidated,
    ).toBe(true);
    expect(channel.posted).toEqual([{ name: "nuti-session", data: "login" }]);
  });

  it("기기 목표가 없으면 가입할 때 목표를 보내지 않는다", async () => {
    stubDocumentCookie();
    const { requests } = reply(() =>
      success({
        accessToken: jwtExpiringIn(600_000),
        refreshToken: "refresh-1",
        newUser: true,
      }),
    );

    await run(authMutations.signup(queryClient), queryClient, {
      signupToken: "signup-1",
      agreements: {
        AGE_14: true,
        TERMS: true,
        PRIVACY: true,
      },
    });
    expect(JSON.parse(requests[0].data as string)).not.toHaveProperty("goal");
  });

  it("가입이 약관 판 충돌(409)로 거절되면 가입 동의 항목을 다시 부른다", async () => {
    const cookies = stubDocumentCookie();
    queryClient.setQueryData(consentItemKeys.all(), { items: [] });
    reply(() => failure(409, "POLICY_VERSION_CONFLICT"));

    await run(authMutations.signup(queryClient), queryClient, {
      signupToken: "signup-1",
      agreements: { AGE_14: true, TERMS: true, PRIVACY: true },
      termsVersion: "old",
    }).catch(() => undefined);

    expect(cookies.get(IDENTITY_COOKIES.accessToken)).toBeUndefined();
    expect(
      queryClient.getQueryState(consentItemKeys.all())?.isInvalidated,
    ).toBe(true);
  });

  it("로그인이 실패하면 토큰을 저장하지 않고 익명 ID를 남긴다", async () => {
    const cookies = stubDocumentCookie({
      [IDENTITY_COOKIES.anonymousId]: "anon-1",
    });
    reply(() => failure(401, "LOGIN_FAILED"));

    await run(authMutations.login(queryClient), queryClient, {
      provider: "KAKAO",
      code: "code-1",
    }).catch(() => undefined);

    expect(cookies.get(IDENTITY_COOKIES.refreshToken)).toBeUndefined();
    expect(cookies.get(IDENTITY_COOKIES.anonymousId)).toBe("anon-1");
    expect(
      queryClient.getQueryData(savedKeys.list("WEIGHT_LOSS")),
    ).toBeDefined();
    expect(channel.posted).toEqual([]);
  });

  it("로그아웃은 토큰을 지우고 익명 ID를 새로 만든 뒤 사용자 캐시만 비운다", async () => {
    const cookies = stubDocumentCookie({
      [IDENTITY_COOKIES.accessToken]: jwtExpiringIn(600_000),
      [IDENTITY_COOKIES.refreshToken]: "refresh-1",
      [IDENTITY_COOKIES.anonymousId]: "anon-1",
      [GOAL_PENDING_COOKIE]: "1",
    });
    reply(() => success(null));

    await run(authMutations.logout(queryClient), queryClient, undefined);

    expect(cookies.get(IDENTITY_COOKIES.accessToken)).toBeUndefined();
    expect(cookies.get(IDENTITY_COOKIES.refreshToken)).toBeUndefined();
    const anonymousId = cookies.get(IDENTITY_COOKIES.anonymousId);
    expect(anonymousId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
    );
    expect(anonymousId).not.toBe("anon-1");
    // 다음에 로그인할 다른 계정에 이 기기 목표를 보내지 않는다
    expect(cookies.get(GOAL_PENDING_COOKIE)).toBeUndefined();
    expect(
      queryClient.getQueryData(savedKeys.list("WEIGHT_LOSS")),
    ).toBeUndefined();
    expect(
      queryClient.getQueryData(onboardingKeys.bootstrap()),
    ).toBeUndefined();
    expect(queryClient.getQueryData(metaKeys.policies())).toEqual({
      privacy: null,
    });
    expect(queryClient.getQueryData(searchKeys.popularKeywords())).toEqual({
      basedAt: null,
      keywords: [],
    });
    expect(channel.posted).toEqual([{ name: "nuti-session", data: "logout" }]);
  });

  it.each(["logout", "withdraw"] as const)(
    "%s가 401이면 서버 세션이 이미 없어 이 기기만 정리한다",
    async (name) => {
      const cookies = stubDocumentCookie({
        [IDENTITY_COOKIES.accessToken]: jwtExpiringIn(600_000),
        [IDENTITY_COOKIES.refreshToken]: "refresh-1",
        [IDENTITY_COOKIES.anonymousId]: "anon-1",
      });
      reply(() => failure(401, "UNAUTHORIZED"));

      await run(
        authMutations[name](queryClient) as MutationObserverOptions<
          unknown,
          Error,
          undefined
        >,
        queryClient,
        undefined,
      ).catch(() => undefined);

      expect(cookies.get(IDENTITY_COOKIES.refreshToken)).toBeUndefined();
      expect(cookies.get(IDENTITY_COOKIES.anonymousId)).not.toBe("anon-1");
      expect(
        queryClient.getQueryData(savedKeys.list("WEIGHT_LOSS")),
      ).toBeUndefined();
      expect(channel.posted).toEqual([
        { name: "nuti-session", data: "logout" },
      ]);
    },
  );

  it("로그아웃하면 이 탭에 둔 이전 계정의 로그인 결과와 가입 토큰을 지운다", async () => {
    stubDocumentCookie({
      [IDENTITY_COOKIES.accessToken]: jwtExpiringIn(600_000),
      [IDENTITY_COOKIES.refreshToken]: "refresh-1",
    });
    const storage = new Map<string, string>();
    vi.stubGlobal("sessionStorage", {
      getItem: (k: string) => storage.get(k) ?? null,
      setItem: (k: string, v: string) => void storage.set(k, v),
      removeItem: (k: string) => void storage.delete(k),
    });
    saveSignedIn({
      status: "SIGNED_IN",
      provider: "KAKAO",
      newUser: false,
      mergedRecordCount: 0,
      merged: null,
      user: { id: "1", email: "a@b.c", nickname: "뉴티", provider: "KAKAO" },
    });
    savePendingSignup({
      provider: "KAKAO",
      signupToken: "t",
      profile: { provider: "KAKAO", email: null, nickname: null },
      receivedAt: Date.now(),
    });
    reply(() => success(null));

    await run(authMutations.logout(queryClient), queryClient, undefined);

    expect(readSignedIn()).toBeNull();
    expect(readPendingSignup()).toBeNull();
  });

  describe("이벤트", () => {
    /** 요청을 보낸 뒤 `/events`로 나간 이벤트와 그때의 익명 ID */
    async function eventsOf(
      name: "logout" | "withdraw",
      answer: ReturnType<typeof success>,
      count = 1,
    ) {
      stubDocumentCookie({
        [IDENTITY_COOKIES.accessToken]: jwtExpiringIn(600_000),
        [IDENTITY_COOKIES.refreshToken]: "refresh-1",
        [IDENTITY_COOKIES.anonymousId]: "anon-1",
      });
      const events = captureEvents();
      reply(() => answer);
      // 실제 브라우저는 락을 따로 도는 task에서 준다. `stubWebLocks`는 바로 줘 요청 헤더보다 먼저 토큰이 지워진다
      vi.stubGlobal("navigator", {
        locks: {
          request: async (_: string, callback: () => unknown) => {
            await new Promise((resolve) => setTimeout(resolve, 0));
            return callback();
          },
        },
      });
      await run(
        authMutations[name](queryClient) as MutationObserverOptions<
          unknown,
          Error,
          undefined
        >,
        queryClient,
        undefined,
      ).catch(() => undefined);
      return (await events.sent(count)).map((e) => ({
        name: e.name,
        props: e.props,
        sameDevice: e.headers.get("X-Anonymous-Id") === "anon-1",
        signedIn: e.headers.has("Authorization"),
      }));
    }

    it("logout은 토큰과 익명 ID를 바꾸기 전 값으로 보낸다", async () => {
      expect(await eventsOf("logout", success(null))).toEqual([
        { name: "logout", props: undefined, sameDevice: true, signedIn: true },
      ]);
    });

    it("로그아웃하지 못했으면 logout을 보내지 않는다", async () => {
      expect(
        await eventsOf("logout", failure(503, "INTERNAL_SERVER_ERROR"), 0),
      ).toEqual([]);
    });

    it("탈퇴에 성공하면 지운 계정 · 이전 익명 ID와 잇지 않고 보낸다", async () => {
      expect(await eventsOf("withdraw", success())).toEqual([
        {
          name: "account_delete",
          props: { success: true },
          sameDevice: false,
          signedIn: false,
        },
      ]);
    });

    it("서버가 이미 로그아웃으로 봐도(401) logout을 보낸다", async () => {
      expect(await eventsOf("logout", failure(401, "UNAUTHORIZED"))).toEqual([
        { name: "logout", props: undefined, sameDevice: true, signedIn: true },
      ]);
    });

    it("탈퇴가 401이면 이 기기를 정리한 뒤 success: false로 보낸다", async () => {
      expect(await eventsOf("withdraw", failure(401, "UNAUTHORIZED"))).toEqual([
        {
          name: "account_delete",
          props: { success: false },
          sameDevice: false,
          signedIn: false,
        },
      ]);
    });

    it("서버에서 지운 뒤 이 기기 정리가 실패해도 success: true 하나만 보낸다", async () => {
      stubDocumentCookie();
      const events = captureEvents();
      reply(() => success());
      vi.stubGlobal("navigator", {
        locks: { request: () => Promise.reject(new Error("락 실패")) },
      });
      await run(
        authMutations.withdraw(queryClient),
        queryClient,
        undefined,
      ).catch(() => undefined);
      expect((await events.sent(1)).map((e) => [e.name, e.props])).toEqual([
        ["account_delete", { success: true }],
      ]);
    });

    it("가입하면 onSignedUp을 결과와 입력으로 한 번 부른다", async () => {
      stubDocumentCookie();
      reply(() =>
        success({
          accessToken: jwtExpiringIn(600_000),
          refreshToken: "refresh-1",
          newUser: true,
        }),
      );
      const onSignedUp = vi.fn();
      const input = { signupToken: "signup-1", agreements: { AGE_14: true } };
      await run(
        authMutations.signup(queryClient, onSignedUp),
        queryClient,
        input,
      );
      expect(onSignedUp).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({ status: "SIGNED_IN", newUser: true }),
        input,
      );
    });

    it("탈퇴에 실패하면 success: false로 보낸다", async () => {
      expect(
        await eventsOf("withdraw", failure(503, "INTERNAL_SERVER_ERROR")),
      ).toEqual([
        {
          name: "account_delete",
          props: { success: false },
          sameDevice: true,
          signedIn: true,
        },
      ]);
    });
  });

  it("로그아웃이 5xx로 실패하면 쿠키와 캐시를 그대로 둔다", async () => {
    const cookies = stubDocumentCookie({
      [IDENTITY_COOKIES.accessToken]: jwtExpiringIn(600_000),
      [IDENTITY_COOKIES.refreshToken]: "refresh-1",
    });
    reply(() => failure(503, "INTERNAL_SERVER_ERROR"));

    await run(authMutations.logout(queryClient), queryClient, undefined).catch(
      () => undefined,
    );

    expect(cookies.get(IDENTITY_COOKIES.refreshToken)).toBe("refresh-1");
    expect(
      queryClient.getQueryData(savedKeys.list("WEIGHT_LOSS")),
    ).toBeDefined();
    expect(channel.posted).toEqual([]);
  });

  it("탈퇴는 사유 없이 DELETE로 보내고 토큰을 지운 뒤 익명 ID를 새로 만든다", async () => {
    const cookies = stubDocumentCookie({
      [IDENTITY_COOKIES.accessToken]: jwtExpiringIn(600_000),
      [IDENTITY_COOKIES.refreshToken]: "refresh-1",
      [IDENTITY_COOKIES.anonymousId]: "anon-1",
    });
    const { requests } = reply(() => success());

    await run(authMutations.withdraw(queryClient), queryClient, undefined);

    expect(requests[0]).toMatchObject({ method: "delete", url: "/users/me" });
    expect(requests[0].params).toBeUndefined();
    expect(cookies.get(IDENTITY_COOKIES.refreshToken)).toBeUndefined();
    const anonymousId = cookies.get(IDENTITY_COOKIES.anonymousId);
    expect(anonymousId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
    );
    expect(anonymousId).not.toBe("anon-1");
    expect(
      queryClient.getQueryData(savedKeys.list("WEIGHT_LOSS")),
    ).toBeUndefined();
  });

  it("탈퇴하면 기기 목표·온보딩 완료 기록도 지워 처음 방문 상태로 돌린다. 로그아웃은 남긴다", async () => {
    const store = new Map([
      ["nuti_onboarding_completed", "1"],
      ["nuti_visit", "{}"],
    ]);
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
      removeItem: (key: string) => store.delete(key),
    });
    const cookies = stubDocumentCookie({
      [IDENTITY_COOKIES.accessToken]: jwtExpiringIn(600_000),
      [IDENTITY_COOKIES.refreshToken]: "refresh-1",
      [DEVICE_GOAL_COOKIE]: "MUSCLE_GAIN",
    });
    reply(() => success(null));

    await run(authMutations.logout(queryClient), queryClient, undefined);
    expect(cookies.get(DEVICE_GOAL_COOKIE)).toBe("MUSCLE_GAIN");
    expect(store.get("nuti_onboarding_completed")).toBe("1");

    await run(authMutations.withdraw(queryClient), queryClient, undefined);
    expect(cookies.get(DEVICE_GOAL_COOKIE)).toBeUndefined();
    expect(store.has("nuti_onboarding_completed")).toBe(false);
    expect(store.has("nuti_visit")).toBe(false);
  });

  it("탈퇴가 401이어도 이 기기는 처음 방문 상태로 돌린다", async () => {
    const store = new Map([
      ["nuti_onboarding_completed", "1"],
      ["nuti_visit", "{}"],
    ]);
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
      removeItem: (key: string) => store.delete(key),
    });
    const cookies = stubDocumentCookie({
      [IDENTITY_COOKIES.accessToken]: jwtExpiringIn(600_000),
      [IDENTITY_COOKIES.refreshToken]: "refresh-1",
      [DEVICE_GOAL_COOKIE]: "MUSCLE_GAIN",
    });
    reply(() => failure(401, "UNAUTHORIZED"));

    await run(
      authMutations.withdraw(queryClient),
      queryClient,
      undefined,
    ).catch(() => undefined);
    expect(cookies.get(DEVICE_GOAL_COOKIE)).toBeUndefined();
    expect(store.has("nuti_onboarding_completed")).toBe(false);
    expect(store.has("nuti_visit")).toBe(false);
  });
});
