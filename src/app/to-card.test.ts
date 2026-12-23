import { describe, expect, it } from "vitest";
import { toProductCard } from "@/lib/product/mapper";
import { productCardDto } from "@/test/product";

import { toCardInput } from "./to-card";

describe("toCardInput", () => {
  it("요청 목표의 점수를 정수로, 등급을 점수 구간으로 바꾸고 태그를 옮긴다(아쉬운 점은 분홍)", () => {
    const card = toProductCard(
      productCardDto({
        imageUrl: "https://img.example/7.jpg",
        goals: [
          { goal: "WEIGHT_LOSS", score: 88.5, grade: "B", label: "맞는 편" },
          { goal: "MUSCLE_GAIN", score: 40.2, grade: "D", label: "안 맞는 편" },
        ],
      }),
    );
    expect(toCardInput(card, "MUSCLE_GAIN")).toEqual({
      id: "7",
      brand: "정식품",
      name: "두유",
      image: "https://img.example/7.jpg",
      imageSize: 400,
      excluded: false,
      ended: false,
      sortText: null,
      score: 40,
      band: 4,
      tags: [
        { label: "고단백", warn: false },
        { label: "고당", warn: true },
      ],
    });
  });

  it("영양소 정렬이면 정렬 값 글(「100g당 단백질 21g」)을 따로 두고 원래 태그는 그대로 둔다", () => {
    const card = toProductCard(
      productCardDto({
        sortValue: {
          nutrient: "PROTEIN",
          value: 21,
          unit: "g",
          basis: "100g",
          text: "100g당 단백질 21g",
        },
      }),
    );
    const input = toCardInput(card, "WEIGHT_LOSS");
    expect(input.sortText).toBe("100g당 단백질 21g");
    expect(input.tags).toEqual([
      { label: "고단백", warn: false },
      { label: "고당", warn: true },
    ]);
  });

  it("점수를 매기지 않는 종류도 정렬 값을 남기고, 단종 · 생산 중단은 배지를 단다", () => {
    const sortValue = {
      nutrient: "PROTEIN",
      value: 21,
      unit: "g",
      basis: "100g",
      text: "100g당 단백질 21g",
    } as const;
    const excluded = toCardInput(
      toProductCard(productCardDto({ state: "SCORE_EXCLUDED", sortValue })),
      "WEIGHT_LOSS",
    );
    expect(excluded).toMatchObject({
      excluded: true,
      sortText: "100g당 단백질 21g",
      tags: [],
    });
    const ended = (
      state: "DISCONTINUED" | "PRODUCTION_STOPPED" | "STOCK_REMAINING",
    ) =>
      toCardInput(toProductCard(productCardDto({ state })), "WEIGHT_LOSS")
        .ended;
    expect(ended("DISCONTINUED")).toBe(true);
    expect(ended("PRODUCTION_STOPPED")).toBe(true);
    expect(ended("STOCK_REMAINING")).toBe(false);
  });

  it("점수가 없는 제품은 점수 · 구간이 null, 브랜드가 없으면 빈 글자", () => {
    const card = toProductCard(
      productCardDto({ goals: [], brandLine: null, state: "NO_SCORE" }),
    );
    expect(toCardInput(card, "WEIGHT_LOSS")).toMatchObject({
      brand: "",
      score: null,
      band: null,
    });
  });

  it("점수를 매기지 않는 종류는 정렬이 아니면 태그 · 정렬 값 없이 excluded로 표시한다", () => {
    const card = toProductCard(
      productCardDto({ goals: [], state: "SCORE_EXCLUDED" }),
    );
    expect(toCardInput(card, "WEIGHT_LOSS")).toMatchObject({
      excluded: true,
      score: null,
      sortText: null,
      tags: [],
    });
  });
});
