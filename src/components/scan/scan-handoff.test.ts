import { afterEach, describe, expect, it, vi } from "vitest";

import { clearDeviceGoal, readDeviceGoal } from "@/lib/goal/device";
import { stubDocumentCookie } from "@/test/browser";

import {
  consumeHandoff,
  readHandoffGoal,
  scanHandoffUrl,
} from "./scan-handoff";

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
