import { describe, expect, it } from "vitest";

import { toHistoryTab } from "./history-tab";

describe("toHistoryTab", () => {
  it("즐겨찾기 · 분석 요청만 받고 나머지는 최근 본 제품", () => {
    expect(toHistoryTab("saved")).toBe("saved");
    expect(toHistoryTab("requests")).toBe("requests");
    expect(toHistoryTab(undefined)).toBe("recent");
    expect(toHistoryTab(null)).toBe("recent");
    expect(toHistoryTab("other")).toBe("recent");
    expect(toHistoryTab(["saved"])).toBe("recent");
  });
});
