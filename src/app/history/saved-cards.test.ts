import { describe, expect, it } from "vitest";
import { toProductCard } from "@/lib/product/mapper";
import type { SavedProductPage } from "@/lib/saved/types";
import { productCardDto } from "@/test/product";

import { toSavedCards } from "./saved-cards";

function page(ids: number[], totalCount: number): SavedProductPage {
  return {
    totalCount,
    hasNext: false,
    items: ids.map((productId) => ({
      product: toProductCard(productCardDto({ productId })),
      savedAt: "2026-12-03T00:30:00",
    })),
  };
}

describe("toSavedCards", () => {
  it("내 목표 기준 카드로 바꾸고 개수는 서버 수다", () => {
    const { items, count } = toSavedCards(
      [page([1, 2], 25)],
      new Set(),
      "MUSCLE_GAIN",
    );
    expect(items.map((i) => [i.id, i.score])).toEqual([
      ["1", 40],
      ["2", 40],
    ]);
    expect(count).toBe(25);
  });

  it("페이지 사이에 다시 온 제품은 처음 받은 카드만 둔다", () => {
    const { items, count } = toSavedCards(
      [page([1, 2], 3), page([2, 3], 3)],
      new Set(),
      "WEIGHT_LOSS",
    );
    expect(items.map((i) => i.id)).toEqual(["1", "2", "3"]);
    expect(count).toBe(3);
  });

  it("해제를 보낸 카드는 빼고 그만큼 개수를 줄인다", () => {
    const { items, count } = toSavedCards(
      [page([1, 2, 3], 3)],
      new Set(["2"]),
      "WEIGHT_LOSS",
    );
    expect(items.map((i) => i.id)).toEqual(["1", "3"]);
    expect(count).toBe(2);
  });

  it("서버 목록에서 이미 빠진 카드는 개수를 두 번 줄이지 않는다", () => {
    const { items, count } = toSavedCards(
      [page([1, 3], 2)],
      new Set(["2"]),
      "WEIGHT_LOSS",
    );
    expect(items.map((i) => i.id)).toEqual(["1", "3"]);
    expect(count).toBe(2);
  });

  it("받은 페이지가 없으면 0개다", () => {
    expect(toSavedCards([], new Set(), "WEIGHT_LOSS")).toEqual({
      items: [],
      count: 0,
    });
  });
});
