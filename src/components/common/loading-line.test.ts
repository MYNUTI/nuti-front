import { describe, expect, it } from "vitest";

import { loadingTextDelay } from "./loading-line";

describe("loadingTextDelay", () => {
  it("기다림이 1초가 될 때까지 남은 시간(이어지는 줄은 앞 줄의 시작부터 센다)", () => {
    expect(loadingTextDelay(0)).toBe(1_000);
    expect(loadingTextDelay(700)).toBe(300);
    expect(loadingTextDelay(1_000)).toBe(0);
    expect(loadingTextDelay(2_500)).toBe(0);
  });
});
