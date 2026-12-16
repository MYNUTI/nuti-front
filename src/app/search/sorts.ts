import type { SearchSort as ApiSearchSort } from "@/lib/search/types";

/** 2-4 정렬(주소 `?sort=`에 남기는 화면 값) */
export type SearchSort =
  "recommended" | "popular" | "score" | "calories" | "protein" | "sugar";

/** 2-4 기본 정렬(SRCH_001 · SRCH_010 — 새 검색어를 치면 다시 추천순) */
export const DEFAULT_SEARCH_SORT: SearchSort = "recommended";

/** 【최종】 정렬 시트 6줄. 2-2 랭킹과 같은 목록 · 같은 순서(SRCH_001 12-06) */
export const SEARCH_SORTS: { value: SearchSort; label: string }[] = [
  { value: "recommended", label: "추천순" },
  { value: "popular", label: "인기순" },
  { value: "score", label: "점수 높은 순" },
  { value: "calories", label: "칼로리 낮은 순" },
  { value: "protein", label: "단백질 많은 순" },
  { value: "sugar", label: "당류 적은 순" },
];

/** 영양소 정렬은 100g(음료 100mL)당 값으로 서버가 정렬한다 */
export const API_SORT: Record<SearchSort, ApiSearchSort> = {
  recommended: "RECOMMENDED",
  popular: "POPULAR",
  score: "SCORE",
  calories: "CALORIES_LOW",
  protein: "PROTEIN_HIGH",
  sugar: "SUGAR_LOW",
};
