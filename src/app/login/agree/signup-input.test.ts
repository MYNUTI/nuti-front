import { describe, expect, it } from "vitest";

import { toSignupInput } from "./signup-input";

const checks = {
  age: true,
  terms: true,
  privacy: true,
  ads: false,
  goalSave: true,
  body: false,
};

describe("toSignupInput", () => {
  it("체크를 동의 항목 코드로 옮기고 지금 약관 · 처리방침 판을 붙인다", () => {
    expect(
      toSignupInput("token", checks, {
        termsVersion: "2026-11",
        privacyVersion: "2026-12",
        items: [],
      }),
    ).toEqual({
      signupToken: "token",
      agreements: {
        AGE_14: true,
        TERMS: true,
        PRIVACY: true,
        MARKETING: false,
        GOAL_ACCOUNT: true,
        BODY_PROFILE: false,
      },
      termsVersion: "2026-11",
      privacyVersion: "2026-12",
    });
  });

  it("판을 아직 못 받았거나 서버에 판이 없으면 보내지 않는다", () => {
    expect(toSignupInput("token", checks, undefined)).toMatchObject({
      termsVersion: undefined,
      privacyVersion: undefined,
    });
    expect(
      toSignupInput("token", checks, {
        termsVersion: null,
        privacyVersion: null,
        items: [],
      }),
    ).toMatchObject({ termsVersion: undefined, privacyVersion: undefined });
  });
});
