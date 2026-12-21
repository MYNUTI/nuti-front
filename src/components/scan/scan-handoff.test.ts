import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { clearDeviceGoal, readDeviceGoal } from "@/lib/goal/device";
import { stubDocumentCookie } from "@/test/browser";
import { detectCameraPlace } from "./camera-place";

import {
  consumeHandoff,
  labelHandoffUrl,
  readHandoffGoal,
  scanHandoffUrl,
} from "./scan-handoff";

function stubNavigator(userAgent: string) {
  vi.stubGlobal("navigator", { userAgent });
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
}

describe("scanHandoffUrl", () => {
  it("목표 · 갈 곳은 「#」 뒤에만 싣는다", () => {
    expect(scanHandoffUrl("https://a.kr", "MUSCLE_GAIN")).toBe(
      "https://a.kr/scan#next=scan&goal=MUSCLE_GAIN",
    );
    expect(scanHandoffUrl("https://a.kr", null)).toBe(
      "https://a.kr/scan#next=scan",
    );
  });
});

describe("readHandoffGoal", () => {
  it("「#」 뒤의 목표만 받고 모르는 값은 버린다", () => {
    expect(readHandoffGoal("#next=scan&goal=WEIGHT_LOSS")).toBe("WEIGHT_LOSS");
    expect(readHandoffGoal("#next=scan&goal=FAST")).toBeNull();
    expect(readHandoffGoal("")).toBeNull();
  });
});

describe("consumeHandoff", () => {
  afterEach(() => {
    clearDeviceGoal();
    vi.unstubAllGlobals();
  });

  it("목표를 기기에 저장하고 「#」을 지운 주소를 돌려준다", () => {
    stubDocumentCookie();
    expect(
      consumeHandoff({
        hash: "#next=scan&goal=MUSCLE_GAIN",
        pathname: "/scan",
        search: "",
      }),
    ).toBe("/scan");
    expect(readDeviceGoal()).toBe("MUSCLE_GAIN");
  });

  it("모르는 목표는 저장하지 않지만 「#」은 지운다", () => {
    stubDocumentCookie();
    expect(
      consumeHandoff({ hash: "#goal=FAST", pathname: "/scan", search: "?a=1" }),
    ).toBe("/scan?a=1");
    expect(readDeviceGoal()).toBeNull();
  });

  it("「#」이 없으면 아무것도 하지 않는다", () => {
    stubDocumentCookie();
    expect(
      consumeHandoff({ hash: "", pathname: "/scan", search: "" }),
    ).toBeNull();
    expect(readDeviceGoal()).toBeNull();
  });
});

describe("3-7 영양성분표 찍기 넘기기", () => {
  beforeEach(() => {
    stubDocumentCookie();
  });
  afterEach(() => {
    clearDeviceGoal();
    vi.unstubAllGlobals();
  });

  it("목표 · 갈 곳은 「#」 뒤에, 찍던 제품은 「?」에 싣는다", () => {
    expect(
      labelHandoffUrl(
        "https://a.kr",
        "WEIGHT_LOSS",
        new URLSearchParams({ gtin: "08801062633029" }),
      ),
    ).toBe(
      "https://a.kr/contribute/label?gtin=08801062633029#next=label&goal=WEIGHT_LOSS",
    );
  });

  it("안드로이드 크롬 intent 주소를 거쳐도 제품은 남는다(「#」 뒤는 버려진다)", () => {
    stubNavigator(
      "Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36 NAVER(inapp; search; 1.0)",
    );
    const place = detectCameraPlace();
    if (place.kind !== "in-app" || !place.openExternal)
      throw new Error("앱 안 브라우저(intent)가 아니다");
    const url = place.openExternal(
      labelHandoffUrl(
        "https://a.kr",
        "WEIGHT_LOSS",
        new URLSearchParams({ gtin: "08801062633029" }),
      ),
    );
    expect(url).toContain("/contribute/label?gtin=08801062633029");
    expect(url).not.toContain("WEIGHT_LOSS");
  });

  it("받으면 목표만 저장하고 「#」 뒤의 다른 값은 쓰지 않는다", () => {
    stubDocumentCookie();
    expect(
      consumeHandoff({
        hash: "#next=label&goal=MUSCLE_GAIN&state=unreadable&top",
        pathname: "/contribute/label",
        search: "?gtin=08801062633029",
      }),
    ).toBe("/contribute/label?gtin=08801062633029");
    expect(readDeviceGoal()).toBe("MUSCLE_GAIN");
  });
});
