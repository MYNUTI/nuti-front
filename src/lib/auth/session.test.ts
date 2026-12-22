import { QueryClient } from "@tanstack/react-query";
import axios from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { toApiError } from "@/lib/api/errors";
import { IDENTITY_COOKIES, subscribeTokens } from "@/lib/api/identity";
import { getFreshAccessToken } from "@/lib/api/refresh";
import {
  readSignedIn,
  saveSignedIn,
  savePendingSignup,
  readPendingSignup,
} from "@/lib/auth/progress";
import { connectSession } from "@/lib/auth/session";
import { GOAL_PENDING_COOKIE } from "@/lib/goal/device-cookie";
import { metaKeys } from "@/lib/me/keys";
import { rankingKeys } from "@/lib/ranking/keys";
import { savedKeys } from "@/lib/saved/keys";
import {
  stubBroadcastChannel,
  stubDocumentCookie,
  stubWebLocks,
} from "@/test/browser";
import { failure, mockAdapter } from "@/test/http";

describe("connectSession", () => {
  let queryClient: QueryClient;
  let channel: ReturnType<typeof stubBroadcastChannel>;
  let disconnect: () => void;

  beforeEach(() => {
    stubWebLocks();
    channel = stubBroadcastChannel();
    queryClient = new QueryClient();
    queryClient.setQueryData(savedKeys.list("WEIGHT_LOSS"), {
      pages: [],
      pageParams: [],
    });
    queryClient.setQueryData(metaKeys.policies(), { privacy: null });
    queryClient.setQueryData(rankingKeys.leaders({ goal: "WEIGHT_LOSS" }), {});
    queryClient.setQueryData(rankingKeys.categories(), { majors: [] });
    disconnect = connectSession(queryClient);
  });
  afterEach(() => {
    disconnect();
    vi.unstubAllGlobals();
  });

  it("다른 탭이 로그아웃하면 사용자 캐시를 비우고 로그인 상태 구독자를 깨운다", () => {
    const listener = vi.fn();
    const release = subscribeTokens(listener);

    channel.fromOtherTab("nuti-session", "logout");

    expect(
      queryClient.getQueryData(savedKeys.list("WEIGHT_LOSS")),
    ).toBeUndefined();
    expect(queryClient.getQueryData(metaKeys.policies())).toEqual({
      privacy: null,
    });
    // 랭킹 카드는 계정마다 다르고, 분류는 사용자와 무관해 남긴다
    expect(
      queryClient.getQueryData(rankingKeys.leaders({ goal: "WEIGHT_LOSS" })),
    ).toBeUndefined();
    expect(queryClient.getQueryData(rankingKeys.categories())).toEqual({
      majors: [],
    });
    expect(listener).toHaveBeenCalledOnce();
    release();
  });

  it("다른 탭이 로그인하면 사용자 조회를 다시 부른다", () => {
    channel.fromOtherTab("nuti-session", "login");
    expect(
      queryClient.getQueryState(savedKeys.list("WEIGHT_LOSS"))?.isInvalidated,
    ).toBe(true);
  });

  it("이 탭의 세션이 만료되면 캐시와 「계정 저장 대기」를 비우고 다른 탭에 알린다", async () => {
    const cookies = stubDocumentCookie({
      [IDENTITY_COOKIES.refreshToken]: "refresh-1",
      [GOAL_PENDING_COOKIE]: "1",
    });
    const http = axios.create({
      adapter: mockAdapter(() => failure(401, "TOKEN_EXPIRED")).adapter,
    });
    http.interceptors.response.use(undefined, (error) =>
      Promise.reject(toApiError(error)),
    );

    await getFreshAccessToken(http);

    expect(
      queryClient.getQueryData(savedKeys.list("WEIGHT_LOSS")),
    ).toBeUndefined();
    expect(channel.posted).toEqual([{ name: "nuti-session", data: "logout" }]);
    expect(cookies.get(GOAL_PENDING_COOKIE)).toBeUndefined();
  });

  it("다른 탭이 로그아웃하면 이 탭에 둔 이전 계정의 로그인 결과와 가입 토큰도 지운다", () => {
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

    channel.fromOtherTab("nuti-session", "login");
    expect(readSignedIn()).not.toBeNull();

    channel.fromOtherTab("nuti-session", "logout");
    expect(readSignedIn()).toBeNull();
    expect(readPendingSignup()).toBeNull();
  });

  it("해제하면 더 받지 않는다", () => {
    disconnect();
    channel.fromOtherTab("nuti-session", "logout");
    expect(
      queryClient.getQueryData(savedKeys.list("WEIGHT_LOSS")),
    ).toBeDefined();
    disconnect = () => {};
  });
});
