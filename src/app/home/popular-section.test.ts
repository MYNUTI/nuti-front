import { describe, expect, it } from "vitest";
import type { RankedProduct, RankingLeaders } from "@/lib/ranking/types";

import { toCoupangCards } from "./popular-section";

const product = (id: string, score: RankedProduct["score"]): RankedProduct => ({
  id,
  rank: 1,
  name: `제품 ${id}`,
  brand: id === "2" ? null : "브랜드",
  imageUrl: null,
  score,
  tags: [{ label: "고단백", warn: false }],
  sortText: null,
});

const leaders = (products: RankedProduct[][]): RankingLeaders => ({
  goal: "WEIGHT_LOSS",
  updatedAt: null,
  groups: products.map((items, i) => ({
    majorCode: String(i + 1).padStart(2, "0"),
    majorName: `대분류 ${i + 1}`,
    items: items.map((p) => ({
      category: { code: p.id, name: "칩", majorCode: null, majorName: null },
      product: p,
    })),
  })),
});

describe("toCoupangCards", () => {
  it("대분류 순서대로 종류마다 1위를 카드로 잇고 점수는 정수로 맞춘다", () => {
    const cards = toCoupangCards(
      leaders([
        [
          product("1", { value: 91.6, band: 1 }),
          product("2", { value: 80, band: 2 }),
        ],
        [product("3", { value: 70.2, band: 3 })],
      ]),
    );
    expect(cards.map((c) => c.id)).toEqual(["1", "2", "3"]);
    expect(cards[0]).toMatchObject({ score: 92, band: 1, brand: "브랜드" });
    expect(cards[1].brand).toBe("");
  });

  it("점수가 없는 제품은 빼고 10장까지만 보인다", () => {
    const many = Array.from({ length: 12 }, (_, i) =>
      product(String(i + 10), { value: 50, band: 3 }),
    );
    const cards = toCoupangCards(leaders([[product("x", null)], many]));
    expect(cards).toHaveLength(10);
    expect(cards[0].id).toBe("10");
  });
});
