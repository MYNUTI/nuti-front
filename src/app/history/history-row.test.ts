import { describe, expect, it } from "vitest";
import type { HistoryItem } from "@/lib/history/types";
import { toProductCard } from "@/lib/product/mapper";
import type { ProductCardDto } from "@/lib/product/types";
import { productCardDto } from "@/test/product";

import { bandGrades, toHistoryRow } from "./history-row";

function item(overrides: Partial<ProductCardDto> = {}): HistoryItem {
  return {
    product: toProductCard(productCardDto(overrides)),
    viewedAt: "2026-12-03T00:30:00+09:00",
  };
}

describe("toHistoryRow", () => {
  it("내 목표의 점수를 정수로, 등급을 구간으로 옮긴다", () => {
    expect(toHistoryRow(item({ saved: true }), "MUSCLE_GAIN")).toEqual({
      id: "7",
      brand: "정식품",
      name: "두유",
      image: null,
      score: { value: 40, band: 4 },
      href: "/product/7",
      more: null,
      saved: true,
      viewedAt: "2026-12-03T00:30:00+09:00",
    });
  });

  it("더 맞는 제품이 있으면 개수와 3-4 링크를 단다", () => {
    expect(
      toHistoryRow(
        item({ better: { status: "AVAILABLE", count: 3 } }),
        "MUSCLE_GAIN",
      ).more,
    ).toEqual({ label: "더 맞는 제품 3개", href: "/product/7/better" });
    expect(
      toHistoryRow(item({ better: { status: "TOP", count: 0 } }), "WEIGHT_LOSS")
        .more,
    ).toBeNull();
  });

  it("점수 없는 제품은 점수 없이 3-7 링크를 단다", () => {
    expect(
      toHistoryRow(item({ goals: [], state: "NO_SCORE" }), "WEIGHT_LOSS"),
    ).toMatchObject({
      score: null,
      more: {
        label: "영양성분표 찍고 점수 보기",
        href: "/contribute/label?product=7",
      },
    });
  });

  it("점수를 매기지 않는 종류는 3-7 링크를 뺀다", () => {
    expect(
      toHistoryRow(item({ goals: [], state: "SCORE_EXCLUDED" }), "WEIGHT_LOSS")
        .more,
    ).toBeNull();
  });
});

describe("bandGrades", () => {
  it("구간을 서버 등급으로, 고르지 않았으면 빈 목록이다", () => {
    expect(bandGrades(3)).toEqual(["C"]);
    expect(bandGrades(null)).toEqual([]);
  });
});
