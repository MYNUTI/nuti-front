import { describe, expect, it } from "vitest";

import type { ConsentState } from "@/lib/consent/types";

import { toConsents, withPending } from "./to-consents";

const state = (item: ConsentState["item"], agreed: boolean): ConsentState => ({
  item,
  label: "",
  required: false,
  agreed,
  changedAt: null,
  termsVersion: null,
  privacyVersion: null,
  documentVersion: null,
});

describe("toConsents", () => {
  it("선택 항목 2개를 줄로 옮기고 필수 항목은 보지 않는다", () => {
    expect(
      toConsents([
        state("TERMS", true),
        state("BODY_PROFILE", false),
        state("MARKETING", true),
      ]),
    ).toEqual({ body: false, ads: true });
  });

  it("기록이 없는 항목은 꺼짐", () => {
    expect(toConsents([])).toEqual({
      body: false,
      ads: false,
    });
  });
});

describe("withPending", () => {
  const server = { body: true, ads: false };

  it("저장 중인 줄만 고른 값으로 덮는다", () => {
    expect(withPending(server, { item: "MARKETING", agreed: true })).toEqual({
      body: true,
      ads: true,
    });
    expect(
      withPending(server, { item: "BODY_PROFILE", agreed: false }),
    ).toEqual({ body: false, ads: false });
  });

  it("저장 중이 아니면(끝났거나 실패해 풀림) 서버 값 그대로", () => {
    expect(withPending(server, undefined)).toBe(server);
  });

  it("서버 값을 아직 못 받았으면 null", () => {
    expect(withPending(null, { item: "MARKETING", agreed: true })).toBeNull();
  });
});
