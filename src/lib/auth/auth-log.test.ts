import { beforeEach, describe, expect, it, vi } from "vitest";

import type { SignedIn } from "@/lib/auth/types";

import { logLoginComplete, logSignupConsent } from "./auth-log";

const logEvent = vi.hoisted(() => vi.fn());
vi.mock("@/lib/logging/track", () => ({ logEvent }));

const signedIn: SignedIn = {
  status: "SIGNED_IN",
  newUser: false,
  mergedRecordCount: 0,
  merged: null,
  user: null,
};

describe("logLoginComplete", () => {
  beforeEach(() => logEvent.mockClear());

  it("옮긴 기록이 없으면 login_complete만 남긴다", () => {
    logLoginComplete(signedIn, {
      screen: "5-6a",
      provider: "KAKAO",
      entry: null,
    });
    expect(logEvent.mock.calls).toEqual([
      [
        "login_complete",
        { screen: "5-6a", props: { provider: "KAKAO", new_user: false } },
      ],
    ]);
  });

  it("알림 띠에서 시작했으면 entry를, 기록을 옮겼으면 record_merge를 남긴다", () => {
    logLoginComplete(
      {
        ...signedIn,
        mergedRecordCount: 3,
        merged: {
          savedProducts: 1,
          goals: 0,
          history: 2,
          analysisRequests: 0,
          reports: 0,
        },
      },
      { screen: "5-6a", provider: "NAVER", entry: "notification_prompt" },
    );
    expect(logEvent.mock.calls).toEqual([
      [
        "login_complete",
        {
          screen: "5-6a",
          props: {
            provider: "NAVER",
            new_user: false,
            entry: "notification_prompt",
          },
        },
      ],
      [
        "record_merge",
        {
          screen: "5-6a",
          props: {
            saved_products: 1,
            goals: 0,
            history: 2,
            analysis_requests: 0,
            reports: 0,
            merged: true,
          },
        },
      ],
    ]);
  });
});

describe("logSignupConsent", () => {
  beforeEach(() => logEvent.mockClear());

  it("선택 항목별로 남기고, 몸 정보에 동의했을 때만 body_profile_consent를 더한다", () => {
    logSignupConsent({ signupToken: "t", agreements: { MARKETING: true } });
    expect(logEvent.mock.calls).toEqual([
      [
        "signup_consent",
        { screen: "5-6", props: { marketing: true, body_profile: false } },
      ],
    ]);
    logEvent.mockClear();
    logSignupConsent({ signupToken: "t", agreements: { BODY_PROFILE: true } });
    expect(logEvent.mock.calls.map(([name]) => name)).toEqual([
      "signup_consent",
      "body_profile_consent",
    ]);
  });
});
