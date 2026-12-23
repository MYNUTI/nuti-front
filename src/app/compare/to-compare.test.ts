import { describe, expect, it } from "vitest";
import { toProductCard } from "@/lib/product/mapper";
import type { CompareItem, NutrientRowDto } from "@/lib/product/types";
import { productCardDto } from "@/test/product";

import { toCompareColumns, toCompareProduct } from "./to-compare";

function row(
  nutrient: NutrientRowDto["nutrient"],
  per100: number | null,
  perServing: number | null,
): NutrientRowDto {
  const amount = (value: number | null) => ({
    value,
    dvPercent: null,
    level: null,
    levelLabel: null,
  });
  return {
    nutrient,
    label: nutrient,
    unit: "g",
    per100g: amount(per100),
    perServing: perServing === null ? null : amount(perServing),
    missing: per100 === null,
    tones: null,
  };
}

const item: CompareItem = {
  product: toProductCard(productCardDto({ productId: 3 })),
  category: { code: "0101", name: "단백질바" },
  serving: { text: "1개(40g)", amount: 40, unit: "g" },
  basis: "100g",
  nutrients: [
    row("CALORIES", 410, 164),
    row("PROTEIN", 30, 12),
    row("SUGAR", null, null),
    row("SODIUM", 300, null),
    row("TRANS_FAT", 0, 0),
  ],
};

describe("toCompareProduct", () => {
  it("코드가 없는 분류는 분류가 없는 것으로 본다", () => {
    expect(
      toCompareProduct(
        { ...item, category: { code: null, name: "간식" } },
        "MUSCLE_GAIN",
      ).category,
    ).toBeNull();
  });

  it("내 목표 점수 · 구간과 표 줄 값(100g당 · 서버의 1회 제공량 값)을 옮긴다", () => {
    expect(toCompareProduct(item, "MUSCLE_GAIN")).toEqual({
      id: "3",
      brand: "정식품",
      name: "두유",
      image: null,
      score: 40,
      band: 4,
      unit: "g",
      per100: {
        calories: 410,
        protein: 30,
        carbohydrate: null,
        sugar: null,
        fat: null,
        sodium: 300,
      },
      perServing: {
        calories: 164,
        protein: 12,
        carbohydrate: null,
        sugar: null,
        fat: null,
        sodium: null,
      },
      serving: 40,
      category: "0101",
      excluded: false,
    });
  });

  it("분류가 없으면 null, 점수를 매기지 않는 카테고리는 excluded", () => {
    expect(
      toCompareProduct(
        {
          ...item,
          category: null,
          product: toProductCard(
            productCardDto({
              productId: 3,
              goals: [],
              state: "SCORE_EXCLUDED",
            }),
          ),
        },
        "WEIGHT_LOSS",
      ),
    ).toMatchObject({ category: null, excluded: true, score: null });
  });

  it("음료는 100mL, 1회 제공량이 없으면 양도 null", () => {
    expect(
      toCompareProduct(
        { ...item, basis: "100mL", serving: null },
        "WEIGHT_LOSS",
      ),
    ).toMatchObject({ unit: "mL", serving: null });
  });

  it("점수가 빠진 제품은 점수 · 구간이 null", () => {
    expect(
      toCompareProduct(
        { ...item, product: toProductCard(productCardDto({ goals: [] })) },
        "WEIGHT_LOSS",
      ),
    ).toMatchObject({ score: null, band: null });
  });
});

describe("toCompareColumns", () => {
  const withScore = (productId: number, score: number | null): CompareItem => ({
    ...item,
    product: toProductCard(
      productCardDto({
        productId,
        goals:
          score === null
            ? []
            : // 목표가 둘 다 있어야 점수가 있는 카드다(`toProductCard`)
              [
                { goal: "WEIGHT_LOSS", score, grade: "B", label: "높음" },
                { goal: "MUSCLE_GAIN", score, grade: "B", label: "높음" },
              ],
      }),
    ),
  });

  it("점수가 같으면 응답(ID 순)이 아니라 담은 순서로 놓는다", () => {
    // 응답은 ID 순(「10」 < 「9」), 담은 순서는 9 → 10
    const items = [withScore(10, 80), withScore(9, 80), withScore(3, 95)];
    expect(
      toCompareColumns(items, ["9", "10", "3"], "WEIGHT_LOSS").map((p) => p.id),
    ).toEqual(["3", "9", "10"]);
  });

  it("점수가 빠진 제품은 담은 순서대로 맨 뒤, 응답에 없는 제품은 뺀다", () => {
    const items = [withScore(1, null), withScore(2, null), withScore(5, 70)];
    expect(
      toCompareColumns(items, ["2", "4", "1", "5"], "WEIGHT_LOSS").map(
        (p) => p.id,
      ),
    ).toEqual(["5", "2", "1"]);
  });
});
