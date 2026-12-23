import { GRADE_BAND, toScore } from "@/app/to-card";
import type { ScoreBand } from "@/components/common/score-ring";
import type { Goal } from "@/lib/goal/types";
import type { CompareItem, NutrientCode } from "@/lib/product/types";

import { byScore } from "./compare-rules";

/** 비교표 줄. 디자인 3-5 그림의 행 순서 */
export type CompareRowKey =
  "calories" | "protein" | "carbohydrate" | "sugar" | "fat" | "sodium";

export type CompareProduct = {
  id: string;
  brand: string | null;
  name: string;
  image: string | null;
  /** 내 목표 점수. 담은 뒤 점수가 빠졌으면 null(「점수 없음」) */
  score: number | null;
  band: ScoreBand | null;
  /** 음료는 100mL당 */
  unit: "g" | "mL";
  /** 100g(mL)당 값. 표시가 없으면 null */
  per100: Record<CompareRowKey, number | null>;
  /** 1회 제공량 값(서버가 계산한 값). 값이 없는 줄은 null */
  perServing: Record<CompareRowKey, number | null>;
  /** 1회 제공량의 양(g · mL). 모르면 null(3-5 1회 제공량으로 볼 때 「1회 제공량 표시 없음」) */
  serving: number | null;
  /** 중분류 코드. 분류가 없으면 null */
  category: string | null;
  /** 점수를 매기지 않는 카테고리(점수 칸에 회색 두 줄 「점수를 매기지 않는 / 카테고리」, 【최종】 10162:17736) */
  excluded: boolean;
};

const ROW_NUTRIENT: Record<CompareRowKey, NutrientCode> = {
  calories: "CALORIES",
  protein: "PROTEIN",
  carbohydrate: "CARBOHYDRATE",
  sugar: "SUGAR",
  fat: "FAT",
  sodium: "SODIUM",
};

const ROW_KEYS = Object.keys(ROW_NUTRIENT) as CompareRowKey[];

/**
 * 비교 응답(`GET /products/compare`) 한 제품 → 3-5 열. 점수 · 구간은 내 목표 기준(서버 등급을 그대로, 3-2와 같다).
 * 1회 제공량 값은 화면에서 곱하지 않고 서버 값을 쓴다(3-2 영양성분과 같은 규칙)
 */
export function toCompareProduct(
  item: CompareItem,
  goal: Goal,
): CompareProduct {
  const { product } = item;
  const result = product.goals?.[goal] ?? null;
  const row = (key: CompareRowKey) =>
    item.nutrients.find((n) => n.nutrient === ROW_NUTRIENT[key]);
  const values = (pick: (key: CompareRowKey) => number | null) =>
    Object.fromEntries(ROW_KEYS.map((key) => [key, pick(key)])) as Record<
      CompareRowKey,
      number | null
    >;
  return {
    id: product.id,
    brand: product.brandLine,
    name: product.name,
    image: product.imageUrl,
    score: result && toScore(result.score),
    band: result && GRADE_BAND[result.grade],
    unit: item.basis === "100mL" ? "mL" : "g",
    per100: values((key) => row(key)?.per100g.value ?? null),
    perServing: values((key) => row(key)?.perServing?.value ?? null),
    serving: item.serving?.amount ?? null,
    category: item.category?.code ?? null,
    excluded: product.state === "SCORE_EXCLUDED",
  };
}

/**
 * 비교 응답 → 표 열(점수가 높은 열부터, 같으면 담은 순서). 요청은 캐시를 맞추려고 ID 순으로 보내 응답도 그 순서라,
 * 비교함(`compareIds`에 담은 순서)대로 다시 놓은 뒤 점수로 정렬한다. 응답에 없는 제품(다시 받는 중에 새로 담은 것)은 뺀다
 */
export function toCompareColumns(
  items: readonly CompareItem[],
  compareIds: readonly string[],
  goal: Goal,
): CompareProduct[] {
  const received = new Map(items.map((item) => [item.product.id, item]));
  return byScore(
    compareIds.flatMap((id) => {
      const item = received.get(id);
      return item ? [toCompareProduct(item, goal)] : [];
    }),
  );
}
