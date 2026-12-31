import { describe, expect, it } from "vitest";

import type { ConsentState } from "@/lib/consent/types";

import { adsConsentChangedAt, adsConsentMessage } from "./ads-consent";

describe("adsConsentMessage", () => {
  it("동의 · 철회에 서버가 기록한 날짜를 붙인다", () => {
    expect(adsConsentMessage(true, "2026-11-23T10:00:00")).toBe(
      "11월 23일 마이뉴티 광고성 정보 수신에 동의했어요",
    );
    expect(adsConsentMessage(false, "2026-11-23T10:00:00")).toBe(
      "11월 23일 마이뉴티 광고성 정보 수신을 철회했어요",
    );
  });

  it("월 · 일 앞에 0을 붙이지 않는다", () => {
    expect(adsConsentMessage(true, "2026-01-05T10:00:00")).toMatch(/^1월 5일 /);
  });

  it("하루의 처음 · 끝도 한국 날짜 그대로 쓴다", () => {
    expect(adsConsentMessage(true, "2027-01-01T00:00:00")).toMatch(/^1월 1일 /);
    expect(adsConsentMessage(false, "2026-12-31T23:59:59")).toMatch(
      /^12월 31일 /,
    );
  });

  it("기록된 시각이 있으면 기기 시계를 보지 않는다", () => {
    expect(
      adsConsentMessage(
        true,
        "2026-11-23T10:00:00",
        new Date("2020-01-01T00:00:00Z"),
      ),
    ).toMatch(/^11월 23일 /);
  });

  it("기록된 시각을 모르면 지금을 한국 날짜로 쓴다", () => {
    expect(
      adsConsentMessage(true, null, new Date("2026-12-31T15:00:00Z")),
    ).toMatch(/^1월 1일 /);
  });
});

describe("adsConsentChangedAt", () => {
  const state = (
    item: ConsentState["item"],
    changedAt: string | null,
  ): ConsentState => ({
    item,
    label: "",
    required: false,
    agreed: true,
    changedAt,
    termsVersion: null,
    privacyVersion: null,
    documentVersion: null,
  });

  it("광고성 정보 항목의 시각을 고른다", () => {
    expect(
      adsConsentChangedAt([
        state("BODY_PROFILE", "2026-11-01T10:00:00"),
        state("MARKETING", "2026-11-23T10:00:00"),
      ]),
    ).toBe("2026-11-23T10:00:00");
  });

  it("응답 전이거나 기록이 없으면 null", () => {
    expect(adsConsentChangedAt(undefined)).toBeNull();
    expect(adsConsentChangedAt([state("MARKETING", null)])).toBeNull();
  });
});
