import { beforeEach, describe, expect, it, vi } from "vitest";

import { logAlternativeTap } from "./alternative-log";

const logEvent = vi.hoisted(() => vi.fn());
vi.mock("@/lib/logging/track", () => ({ logEvent }));

describe("logAlternativeTap", () => {
  beforeEach(() => logEvent.mockClear());

  it("보던 제품의 등급과 누른 제품의 구간을 등급으로 보낸다", () => {
    logAlternativeTap("3-4", "D", 1);
    expect(logEvent).toHaveBeenCalledWith("alternative_tap", {
      screen: "3-4",
      props: { from_grade: "D", to_grade: "A" },
    });
  });

  it("등급이 없으면 null로 보낸다", () => {
    logAlternativeTap("3-2", null, null);
    expect(logEvent).toHaveBeenCalledWith("alternative_tap", {
      screen: "3-2",
      props: { from_grade: null, to_grade: null },
    });
  });
});
