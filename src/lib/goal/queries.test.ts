import {
  MutationObserver,
  QueryClient,
  type MutationObserverOptions,
} from "@tanstack/react-query";
import type { InternalAxiosRequestConfig } from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "@/lib/api/client";
import { deleteCookie, IDENTITY_COOKIES } from "@/lib/api/identity";
import {
  DEVICE_GOAL_COOKIE,
  GOAL_PENDING_COOKIE,
} from "@/lib/goal/device-cookie";
import { goalKeys } from "@/lib/goal/keys";
import {
  applyAccountGoal,
  goalMutations,
  retryAccountGoal,
} from "@/lib/goal/queries";
import { meKeys } from "@/lib/me/keys";
import { onboardingKeys } from "@/lib/onboarding/keys";
import { productKeys } from "@/lib/product/keys";
import { stubDocumentCookie, stubWebLocks } from "@/test/browser";
import {
  failure,
  jwtExpiringIn,
  mockAdapter,
  success,
  type Reply,
} from "@/test/http";

const originalAdapter = api.defaults.adapter;

function run<TData, TVariables>(
  options: MutationObserverOptions<TData, Error, TVariables>,
  queryClient: QueryClient,
  variables: TVariables,
) {
  return new MutationObserver(queryClient, options).mutate(variables);
}

const loggedIn = {
  [IDENTITY_COOKIES.accessToken]: jwtExpiringIn(600_000),
  [IDENTITY_COOKIES.refreshToken]: "refresh-1",
};

function myGoal(appliedAt?: string) {
  return {
    goal: "MUSCLE_GAIN",
    label: "근육 증가",
    ...(appliedAt && { appliedAt }),
  };
}

function reply(handler: (config: InternalAxiosRequestConfig) => Reply) {
  const mock = mockAdapter(handler);
  api.defaults.adapter = mock.adapter;
  return mock;
}

describe("goalMutations.change", () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    stubWebLocks();
    queryClient = new QueryClient();
  });
  afterEach(() => {
    api.defaults.adapter = originalAdapter;
    vi.unstubAllGlobals();
  });

  it("로그인하지 않았으면 기기에만 저장하고 서버에 보내지 않는다", async () => {
    const cookies = stubDocumentCookie();
    const { requests } = reply(() => success());

    await expect(
      run(goalMutations.change(queryClient), queryClient, "MUSCLE_GAIN"),
    ).resolves.toBe(false);
    expect(cookies.get(DEVICE_GOAL_COOKIE)).toBe("MUSCLE_GAIN");
    expect(requests).toHaveLength(0);
  });

  it("로그인했으면 계정에도 저장하고 계정 목표를 보여 주는 조회만 다시 부른다", async () => {
    stubDocumentCookie(loggedIn);
    const { requests } = reply(() =>
      success({
        goal: "MUSCLE_GAIN",
        label: "근육 증가",
        appliedAt: "2026-11-23T10:00:00",
        recalculation: null,
      }),
    );
    for (const key of [
      meKeys.summary(),
      onboardingKeys.bootstrap(),
      productKeys.detail("7"),
    ])
      queryClient.setQueryData(key, {});

    await expect(
      run(goalMutations.change(queryClient), queryClient, "MUSCLE_GAIN"),
    ).resolves.toBe(true);
    expect(requests[0]).toMatchObject({ method: "put", url: "/me/goal" });
    expect(JSON.parse(requests[0].data as string)).toEqual({
      goal: "MUSCLE_GAIN",
    });
    const isInvalidated = (key: readonly unknown[]) =>
      queryClient.getQueryState(key)?.isInvalidated;
    expect(isInvalidated(meKeys.summary())).toBe(true);
    expect(isInvalidated(onboardingKeys.bootstrap())).toBe(true);
    // 결과는 두 목표 점수를 함께 줘 다시 부르면 조회수만 오른다
    expect(isInvalidated(productKeys.detail("7"))).toBe(false);
  });

  it("계정 저장이 실패해도 실패로 끝내지 않고 기기 목표는 바뀐 채 둔다", async () => {
    const cookies = stubDocumentCookie(loggedIn);
    reply(() => failure(503, "INTERNAL_SERVER_ERROR"));

    await expect(
      run(goalMutations.change(queryClient), queryClient, "MUSCLE_GAIN"),
    ).resolves.toBe(false);
    expect(cookies.get(DEVICE_GOAL_COOKIE)).toBe("MUSCLE_GAIN");
    expect(cookies.get(GOAL_PENDING_COOKIE)).toBe("1");
  });

  it("계정에 저장하면 「계정 저장 대기」를 지운다", async () => {
    const cookies = stubDocumentCookie({
      ...loggedIn,
      [GOAL_PENDING_COOKIE]: "1",
    });
    reply(() =>
      success({
        goal: "MUSCLE_GAIN",
        label: "근육 증가",
        appliedAt: "2026-11-23T10:00:00",
        recalculation: null,
      }),
    );

    await expect(
      run(goalMutations.change(queryClient), queryClient, "MUSCLE_GAIN"),
    ).resolves.toBe(true);
    expect(cookies.get(GOAL_PENDING_COOKIE)).toBeUndefined();
  });

  it("목표 바꾸기와 다시 보내기는 차례로 돌아, 앞에서 저장했으면 다시 보내기는 요청 없이 끝난다", async () => {
    stubDocumentCookie({ ...loggedIn, [GOAL_PENDING_COOKIE]: "1" });
    const { requests } = reply(() =>
      success({
        goal: "MUSCLE_GAIN",
        label: "근육 증가",
        appliedAt: "2026-11-23T10:00:00",
        recalculation: null,
      }),
    );

    const [changed, retried] = await Promise.all([
      run(goalMutations.change(queryClient), queryClient, "MUSCLE_GAIN"),
      retryAccountGoal(queryClient),
    ]);
    expect([changed, retried]).toEqual([true, false]);
    expect(requests.map((r) => r.method)).toEqual(["put"]);
  });

  it("로그인하지 않았으면 「계정 저장 대기」를 건드리지 않는다", async () => {
    const cookies = stubDocumentCookie({ [GOAL_PENDING_COOKIE]: "1" });
    reply(() => success());

    await run(goalMutations.change(queryClient), queryClient, "MUSCLE_GAIN");
    expect(cookies.get(GOAL_PENDING_COOKIE)).toBe("1");
  });
});

describe("retryAccountGoal", () => {
  afterEach(() => {
    api.defaults.adapter = originalAdapter;
    vi.unstubAllGlobals();
  });

  it("「계정 저장 대기」가 남아 있으면 기기 목표를 계정에 저장하고 표시를 지운다", async () => {
    const cookies = stubDocumentCookie({
      ...loggedIn,
      [DEVICE_GOAL_COOKIE]: "WEIGHT_LOSS",
      [GOAL_PENDING_COOKIE]: "1",
    });
    stubWebLocks();
    const { requests } = reply(() =>
      success({
        goal: "WEIGHT_LOSS",
        label: "다이어트",
        appliedAt: "2026-11-23T10:00:00",
        recalculation: null,
      }),
    );

    await expect(retryAccountGoal(new QueryClient())).resolves.toBe(true);
    expect(requests[0]).toMatchObject({ method: "put", url: "/me/goal" });
    expect(JSON.parse(requests[0].data as string)).toEqual({
      goal: "WEIGHT_LOSS",
    });
    expect(cookies.get(GOAL_PENDING_COOKIE)).toBeUndefined();
  });

  it("표시가 없으면 아무것도 보내지 않는다", async () => {
    stubDocumentCookie({ ...loggedIn, [DEVICE_GOAL_COOKIE]: "WEIGHT_LOSS" });
    stubWebLocks();
    const { requests } = reply(() => success());

    await expect(retryAccountGoal(new QueryClient())).resolves.toBe(false);
    expect(requests).toHaveLength(0);
  });

  it("로그인 토큰 없이 표시만 남았으면 보내지 않고 표시를 지운다(다음에 로그인한 다른 계정에 보내지 않게)", async () => {
    const cookies = stubDocumentCookie({
      [DEVICE_GOAL_COOKIE]: "WEIGHT_LOSS",
      [GOAL_PENDING_COOKIE]: "1",
    });
    stubWebLocks();
    const { requests } = reply(() => success());

    await expect(retryAccountGoal(new QueryClient())).resolves.toBe(false);
    expect(requests).toHaveLength(0);
    expect(cookies.get(GOAL_PENDING_COOKIE)).toBeUndefined();
    expect(cookies.get(DEVICE_GOAL_COOKIE)).toBe("WEIGHT_LOSS");
  });

  it("다시 보내도 실패하면 표시를 남긴다", async () => {
    const cookies = stubDocumentCookie({
      ...loggedIn,
      [DEVICE_GOAL_COOKIE]: "WEIGHT_LOSS",
      [GOAL_PENDING_COOKIE]: "1",
    });
    stubWebLocks();
    reply(() => failure(503, "INTERNAL_SERVER_ERROR"));

    await expect(retryAccountGoal(new QueryClient())).resolves.toBe(false);
    expect(cookies.get(GOAL_PENDING_COOKIE)).toBe("1");
  });
});

describe("applyAccountGoal", () => {
  afterEach(() => {
    api.defaults.adapter = originalAdapter;
    vi.unstubAllGlobals();
  });

  it("계정에 저장한 목표가 있으면 기기 목표를 맞춘다", async () => {
    const cookies = stubDocumentCookie({
      ...loggedIn,
      [DEVICE_GOAL_COOKIE]: "WEIGHT_LOSS",
    });
    stubWebLocks();
    reply(() => success(myGoal("2026-11-20T10:00:00")));

    await applyAccountGoal(new QueryClient());
    expect(cookies.get(DEVICE_GOAL_COOKIE)).toBe("MUSCLE_GAIN");
  });

  it("대기 표시가 있어도 기기 목표가 없으면 계정 목표를 받는다", async () => {
    const cookies = stubDocumentCookie({
      ...loggedIn,
      [GOAL_PENDING_COOKIE]: "1",
    });
    stubWebLocks();
    reply(() => success(myGoal("2026-11-20T10:00:00")));

    await applyAccountGoal(new QueryClient());
    expect(cookies.get(DEVICE_GOAL_COOKIE)).toBe("MUSCLE_GAIN");
  });

  it("「계정 저장 대기」가 남아 있으면 반대로 기기 목표를 계정에 저장한다", async () => {
    const cookies = stubDocumentCookie({
      ...loggedIn,
      [DEVICE_GOAL_COOKIE]: "WEIGHT_LOSS",
      [GOAL_PENDING_COOKIE]: "1",
    });
    stubWebLocks();
    const { requests } = reply((config) =>
      config.method === "get"
        ? success(myGoal("2026-11-20T10:00:00"))
        : success({
            goal: "WEIGHT_LOSS",
            label: "다이어트",
            appliedAt: "2026-11-23T10:00:00",
            recalculation: null,
          }),
    );

    await applyAccountGoal(new QueryClient());
    expect(cookies.get(DEVICE_GOAL_COOKIE)).toBe("WEIGHT_LOSS");
    expect(requests.map((r) => r.method)).toEqual(["put"]);
    expect(cookies.get(GOAL_PENDING_COOKIE)).toBeUndefined();
  });

  it("계정에 저장한 목표가 없으면 기기 목표를 계정에 저장한다", async () => {
    const cookies = stubDocumentCookie({
      ...loggedIn,
      [DEVICE_GOAL_COOKIE]: "WEIGHT_LOSS",
    });
    stubWebLocks();
    const { requests } = reply((config) =>
      config.method === "get"
        ? success(myGoal())
        : success({
            goal: "WEIGHT_LOSS",
            label: "다이어트",
            appliedAt: "2026-11-23T10:00:00",
            recalculation: null,
          }),
    );

    await applyAccountGoal(new QueryClient());
    expect(requests.map((r) => r.method)).toEqual(["get", "put"]);
    expect(JSON.parse(requests[1].data as string)).toEqual({
      goal: "WEIGHT_LOSS",
    });
    expect(cookies.get(DEVICE_GOAL_COOKIE)).toBe("WEIGHT_LOSS");
    expect(cookies.get(GOAL_PENDING_COOKIE)).toBeUndefined();
  });

  it("계정에 목표가 없어 저장하다 실패하면 「계정 저장 대기」를 남긴다", async () => {
    const cookies = stubDocumentCookie({
      ...loggedIn,
      [DEVICE_GOAL_COOKIE]: "WEIGHT_LOSS",
    });
    stubWebLocks();
    reply((config) =>
      config.method === "get"
        ? success(myGoal())
        : failure(503, "INTERNAL_SERVER_ERROR"),
    );

    await applyAccountGoal(new QueryClient());
    expect(cookies.get(GOAL_PENDING_COOKIE)).toBe("1");
  });

  it("계정 목표를 읽는 동안 로그아웃하면 「계정 저장 대기」를 남기지 않는다", async () => {
    const cookies = stubDocumentCookie({
      ...loggedIn,
      [DEVICE_GOAL_COOKIE]: "WEIGHT_LOSS",
    });
    stubWebLocks();
    const { requests } = reply(() => {
      deleteCookie(IDENTITY_COOKIES.accessToken);
      deleteCookie(IDENTITY_COOKIES.refreshToken);
      return success(myGoal());
    });

    await applyAccountGoal(new QueryClient());
    expect(requests.map((r) => r.method)).toEqual(["get"]);
    expect(cookies.get(GOAL_PENDING_COOKIE)).toBeUndefined();
  });

  it("계정에도 기기에도 목표가 없으면 아무것도 저장하지 않는다", async () => {
    const cookies = stubDocumentCookie(loggedIn);
    stubWebLocks();
    const { requests } = reply(() => success(myGoal()));

    await applyAccountGoal(new QueryClient());
    expect(requests.map((r) => r.method)).toEqual(["get"]);
    expect(cookies.get(DEVICE_GOAL_COOKIE)).toBeUndefined();
    expect(cookies.get(GOAL_PENDING_COOKIE)).toBeUndefined();
  });
});

describe("goalKeys", () => {
  it("목표 조회 키는 목표 키로 시작한다", () => {
    expect(goalKeys.mine()[0]).toBe(goalKeys.all[0]);
  });
});
