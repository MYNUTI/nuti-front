import { afterEach, describe, expect, it, vi } from "vitest";

import { firstPaintAt, loadingTextDelay } from "./loading-line";

describe("loadingTextDelay", () => {
  it("기다림이 1초가 될 때까지 남은 시간(이어지는 줄은 앞 줄의 시작부터 센다)", () => {
    expect(loadingTextDelay(0)).toBe(1_000);
    expect(loadingTextDelay(700)).toBe(300);
    expect(loadingTextDelay(1_000)).toBe(0);
    expect(loadingTextDelay(2_500)).toBe(0);
  });
});

describe("firstPaintAt", () => {
  afterEach(() => vi.restoreAllMocks());

  it("첫 화면이 보인 시각", () => {
    vi.spyOn(performance, "getEntriesByName").mockReturnValue([
      { startTime: 300 } as PerformanceEntry,
    ]);
    expect(firstPaintAt()).toBe(300);
  });

  it("아직 그려지지 않았으면 이동을 시작한 때(0)가 아니라 지금", () => {
    vi.spyOn(performance, "getEntriesByName").mockReturnValue([]);
    vi.spyOn(performance, "now").mockReturnValue(1_500);
    expect(firstPaintAt()).toBe(1_500);
  });
});
