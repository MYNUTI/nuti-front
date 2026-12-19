import { afterEach, describe, expect, it, vi } from "vitest";

import { stubSessionStorage } from "@/test/browser";

import {
  clearPickFor,
  readPickFor,
  rememberPickFor,
  withPickMark,
} from "./pick";

describe("고르는 중인 바코드(이 탭)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("기억한 바코드를 30분 동안 읽고 지우면 없다", () => {
    stubSessionStorage();
    rememberPickFor("08801062633029", 1_000);
    expect(readPickFor(1_000 + 29 * 60 * 1000)).toBe("08801062633029");
    expect(readPickFor(1_000 + 31 * 60 * 1000)).toBeNull();
    clearPickFor();
    expect(readPickFor(1_000)).toBeNull();
  });

  it("체크 숫자가 틀리거나 모양이 이상한 값은 버린다", () => {
    const store = stubSessionStorage();
    store.set(
      "nuti_pick_for",
      JSON.stringify({ gtin: "08801062633028", at: 0 }),
    );
    expect(readPickFor(0)).toBeNull();
    store.set("nuti_pick_for", "{");
    expect(readPickFor(0)).toBeNull();
  });
});

describe("withPickMark", () => {
  it("고르는 중일 때만 바코드 없는 표식을 붙인다", () => {
    expect(withPickMark("/product/7", true)).toBe("/product/7?via=pick");
    expect(withPickMark("/product/7?a=1", true)).toBe(
      "/product/7?a=1&via=pick",
    );
    expect(withPickMark("/product/7", false)).toBe("/product/7");
  });
});
