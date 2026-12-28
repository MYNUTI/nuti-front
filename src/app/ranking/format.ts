/*
 * 2-2 점수 순위의 글자 · 주소 값 다루기. `review/v3-rankings`의 `src/lib/ranking/format.ts`를 옮겼다.
 */
import { RANKING_PAGE_SIZE } from "@/lib/ranking/page-size";

import { toChosung } from "../search/hangul";

import {
  particleEulReul,
  particleEunNeun,
  particleIga,
  particleWa,
} from "@/app/search/hangul";

import {
  findMajor,
  INGREDIENT_CHIPS,
  type IngredientChip,
  NO_FILTERS,
  NUTRIENT_CHIPS,
  type NutrientFilter,
  type RankingFilters,
  type RankingGoal,
  type RankingSort,
  type Seller,
  SWEETENER_INCLUDED,
} from "./model";

/** 화면에서 부르는 목표 이름. 서버 문구는 「체중 감량」이라 화면 이름을 따로 둔다 */
export const RANKING_GOAL_LABEL: Record<RankingGoal, string> = {
  WEIGHT_LOSS: "다이어트",
  MUSCLE_GAIN: "근육 증가",
};

/**
 * 정렬 시트의 줄(【최종】 2-2 정렬 고르기 · SRCH_007 12-06). 2-4 검색과 같은 6줄 · 같은 순서이고 2-2 기본은 인기순(12-20 대표 결정, SRCH_007 · SRCH_010).
 * 추천순 · 인기순 규칙은 서버(SRCH_010)가 정한다
 */
export const RANKING_SORT_OPTIONS: { value: RankingSort; label: string }[] = [
  { value: "RECOMMENDED", label: "추천순" },
  { value: "POPULAR", label: "인기순" },
  { value: "SCORE", label: "점수 높은 순" },
  { value: "CALORIES_LOW", label: "칼로리 낮은 순" },
  { value: "PROTEIN_HIGH", label: "단백질 많은 순" },
  { value: "SUGAR_LOW", label: "당류 적은 순" },
];

export type FilterTab = "seller" | "brand" | "nutrient" | "ingredient";

export const FILTER_TAB_LABEL: Record<FilterTab, string> = {
  seller: "판매처",
  brand: "브랜드",
  nutrient: "영양성분",
  ingredient: "원재료",
};

/**
 * 대분류 코드 → 그림 이름(`public/home/category/<이름>.png`, 홈 대분류 타일과 같은 그림).
 * 【최종】 그림 한 장(5×3)을 칸마다 잘라 썼다. 2-5f 메모 「안 정함: 분류 아이콘」
 */
export const MAJOR_ICON: Record<string, string> = {
  "01": "diet-protein",
  "02": "ready-meal",
  "03": "drink",
  "04": "bakery",
  "05": "snack",
  "06": "noodle",
  "07": "meat",
  "08": "dairy",
  "09": "seafood",
  "10": "grain",
  "11": "coffee-tea",
  "12": "seasoning",
  "13": "side-dish",
  "14": "health",
  "15": "fruit-veg",
};

/**
 * 2-2 기본 정렬. 서버 기본값(점수 높은 순)은 그대로라 화면이 늘 실어 보낸다(SRCH_010). 「○○ 순위 보기」처럼 점수가 더 높은
 * 제품을 보러 가는 링크는 `scoreRankingHref`로 점수 높은 순을 연다
 */
export const DEFAULT_RANKING_SORT: RankingSort = "POPULAR";

/** 【최종】 메모: 목록 끝에 닿을 때마다 다음 12개 */
export { RANKING_PAGE_SIZE };

/** 주소로 되살릴 때 이어 부르는 페이지 수 상한. `?n=`이 커도 요청이 끝없이 나가지 않게 한다(2-4와 같다) */
export const MAX_RESTORE_PAGES = 10;

/** 주소의 `?n=`(불러온 개수)을 읽는다. 12의 배수로 올리고(상한 10페이지), 틀렸거나 12 이하면 12 */
export function parseRankingShown(value: unknown): number {
  const n = Number(value);
  return Number.isInteger(n) && n > RANKING_PAGE_SIZE
    ? Math.min(Math.ceil(n / RANKING_PAGE_SIZE), MAX_RESTORE_PAGES) *
        RANKING_PAGE_SIZE
    : RANKING_PAGE_SIZE;
}

/** 주소의 `?sort=` 값을 정렬로 읽는다. 시트에 없는 값은 기본 정렬 */
export function parseRankingSort(value: unknown): RankingSort {
  return (
    RANKING_SORT_OPTIONS.find((option) => option.value === value)?.value ??
    DEFAULT_RANKING_SORT
  );
}

/** 필터 시트 판매처 탭의 줄(【최종】 2-5b, 홈 「판매처별로 보기」와 같은 순서) */
export const SELLER_OPTIONS: { value: Seller; label: string }[] = [
  { value: "COUPANG", label: "쿠팡" },
  { value: "CU", label: "CU" },
  { value: "GS25", label: "GS25" },
  { value: "SEVEN_ELEVEN", label: "세븐일레븐" },
  { value: "EMART24", label: "이마트24" },
  { value: "OLIVE_YOUNG", label: "올리브영" },
  { value: "KURLY", label: "컬리" },
];

export const sellerLabel = (seller: Seller) =>
  SELLER_OPTIONS.find((o) => o.value === seller)!.label;

/** 주소의 `?seller=`(여러 번 올 수 있다)를 판매처로 읽는다. 모르는 값은 버리고 시트 순서로 둔다 */
export function parseRankingSellers(value: unknown): Seller[] {
  const values = Array.isArray(value) ? value : [value];
  return SELLER_OPTIONS.map((o) => o.value).filter((s) => values.includes(s));
}

/** 주소의 `?seller=` · `?brand=` · `?nutrient=` · `?ingredient=`를 필터로 읽는다 */
export function parseRankingFilters(
  seller: unknown,
  brand: unknown,
  nutrient: unknown,
  ingredient: unknown,
): RankingFilters {
  return {
    sellers: parseRankingSellers(seller),
    brands: parseRankingBrands(brand),
    nutrients: parseRankingNutrients(nutrient),
    ingredients: parseRankingIngredients(ingredient),
  };
}

export const hasFilters = (filters: RankingFilters) =>
  filters.sellers.length > 0 ||
  filters.brands.length > 0 ||
  filters.nutrients.length > 0 ||
  filters.ingredients.length > 0;

/** 주소의 `?ingredient=`(여러 번 올 수 있다)를 원재료 칩으로 읽는다. 모르는 값은 버리고 칩 순서로 둔다 */
export function parseRankingIngredients(value: unknown): IngredientChip[] {
  const values = Array.isArray(value) ? value : [value];
  return INGREDIENT_CHIPS.map((c) => c.code).filter((c) => values.includes(c));
}

export const ingredientLabel = (code: IngredientChip) =>
  INGREDIENT_CHIPS.find((c) => c.code === code)!.label;

/** 고른 원재료 칩 글자: 1개면 그 이름, 2개 이상이면 「무설탕 외 2」(【최종】 10030:18340) */
export function ingredientChipLabel(ingredients: IngredientChip[]): string {
  if (ingredients.length === 0) return "원재료";
  const first = ingredientLabel(ingredients[0]);
  return ingredients.length === 1
    ? first
    : `${first} 외 ${ingredients.length - 1}`;
}

/**
 * 원재료 칩 하나를 고르거나 푼다. 「무감미료」와 감미료 「포함」 줄 칩은 같이 고르면 늘 0개라 나중에 누른 쪽만 남기고
 * 앞에 고른 쪽을 푼다(【최종】 10030:18334). 결과는 칩 순서로 두고, 이번에 풀린 칩을 함께 돌려준다
 */
export function toggleIngredient(
  selected: readonly IngredientChip[],
  chip: IngredientChip,
): { next: IngredientChip[]; released: IngredientChip[] } {
  if (selected.includes(chip))
    return { next: selected.filter((c) => c !== chip), released: [] };
  const conflicts =
    chip === "NO_SWEETENER"
      ? SWEETENER_INCLUDED
      : SWEETENER_INCLUDED.includes(chip)
        ? (["NO_SWEETENER"] as const)
        : [];
  const released = selected.filter((c) =>
    (conflicts as readonly IngredientChip[]).includes(c),
  );
  return {
    next: INGREDIENT_CHIPS.map((c) => c.code).filter(
      (c) => c === chip || (selected.includes(c) && !released.includes(c)),
    ),
    released,
  };
}

/** 「알룰로스를 골라서 무감미료는 해제했어요」 · 「무감미료를 골라서 스테비아와 알룰로스는 해제했어요」 */
export function ingredientReleasedMessage(
  chosen: IngredientChip,
  released: readonly IngredientChip[],
): string {
  const name = ingredientLabel(chosen);
  const labels = released.map(ingredientLabel);
  const last = labels.at(-1)!;
  const list =
    labels.length === 1
      ? last
      : `${labels.slice(0, -1).join(", ")}${particleWa(labels.at(-2)!)} ${last}`;
  return `${name}${particleEulReul(name)} 골라서 ${list}${particleEunNeun(last)} 해제했어요`;
}

/** 주소의 `?nutrient=`(여러 번 올 수 있다)를 영양성분 칩으로 읽는다. 모르는 값은 버리고 칩 순서로 둔다 */
export function parseRankingNutrients(value: unknown): NutrientFilter[] {
  const values = Array.isArray(value) ? value : [value];
  return NUTRIENT_CHIPS.map((c) => c.code).filter((c) => values.includes(c));
}

export const nutrientLabel = (code: NutrientFilter) =>
  NUTRIENT_CHIPS.find((c) => c.code === code)!.label;

/**
 * 고른 영양성분 칩 글자: 1개면 그 이름, 2개 이상이면 「영양성분 2」. 여럿일 때는 그림 · 메모에 없어
 * 2-5 브랜드 메모(「브랜드 2」)를 따랐다(남은 질문 32)
 */
export function nutrientChipLabel(nutrients: NutrientFilter[]): string {
  if (nutrients.length === 0) return "영양성분";
  return nutrients.length === 1
    ? nutrientLabel(nutrients[0])
    : `영양성분 ${nutrients.length}`;
}

/** 주소 값에 필터를 쓴다(있던 필터 값은 지우고 다시 쓴다. 다른 값은 그대로) */
export function writeFilterParams(
  params: URLSearchParams,
  filters: RankingFilters,
) {
  params.delete("seller");
  for (const seller of filters.sellers) params.append("seller", seller);
  params.delete("brand");
  for (const brand of filters.brands) params.append("brand", brand);
  params.delete("nutrient");
  for (const nutrient of filters.nutrients) params.append("nutrient", nutrient);
  params.delete("ingredient");
  for (const ingredient of filters.ingredients)
    params.append("ingredient", ingredient);
}

/**
 * 대분류 전체 기준 줄 앞에 붙는 걸린 필터(【최종】 「쿠팡 제품만, …」). 그림은 판매처 하나뿐이라 여럿 · 다른 탭은
 * 고른 값을 「 · 」로 잇는다(남은 질문 37). 걸린 필터가 없으면 null
 */
export function filterSummary(filters: RankingFilters): string | null {
  const values = [
    ...filters.sellers.map(sellerLabel),
    ...filters.brands,
    ...filters.nutrients.map(nutrientLabel),
    ...filters.ingredients.map(ingredientLabel),
  ];
  return values.length > 0 ? `${values.join(" · ")} 제품만` : null;
}

/**
 * 필터 결과 0건 화면 제목(SRCH_007 · K14): 「CU, 칼만스 필터에 맞는 단백질 음료가 없어요」. 고른 값은 판매처 · 브랜드 ·
 * 영양성분 · 원재료 순으로 쉼표로 잇고, 제목에 (0개)는 쓰지 않는다. kind는 지금 종류 이름(중분류 · 대분류, 고르지 않았으면 「제품」)
 */
export function noResultTitle(filters: RankingFilters, kind: string): string {
  const values = [
    ...filters.sellers.map(sellerLabel),
    ...filters.brands,
    ...filters.nutrients.map(nutrientLabel),
    ...filters.ingredients.map(ingredientLabel),
  ];
  return `${values.join(", ")} 필터에 맞는 ${kind}${particleIga(kind)} 없어요`;
}

/** 주소의 `?brand=`(여러 번 올 수 있다)를 브랜드 이름으로 읽는다. 빈 값 · 겹친 값은 버린다 */
export function parseRankingBrands(value: unknown): string[] {
  const values = Array.isArray(value) ? value : [value];
  return [
    ...new Set(
      values
        .filter((v): v is string => typeof v === "string")
        .map((v) => v.trim())
        .filter(Boolean),
    ),
  ];
}

// 2-5 메모: 칩의 브랜드 이름은 8자를 넘으면 말줄임
const BRAND_CHIP_MAX = 8;

/** 고른 브랜드 칩 글자(2-5 메모): 1곳이면 그 이름(8자 넘으면 말줄임), 2곳 이상이면 「브랜드 2」 */
export function brandChipLabel(brands: string[]): string {
  if (brands.length === 0) return "브랜드";
  if (brands.length > 1) return `브랜드 ${brands.length}`;
  const chars = Array.from(brands[0]);
  return chars.length > BRAND_CHIP_MAX
    ? `${chars.slice(0, BRAND_CHIP_MAX).join("")}…`
    : brands[0];
}

// 겹자음은 사전처럼 홑자음 머리에 넣는다(ㄲ → ㄱ)
const DOUBLE_CONSONANT: Record<string, string> = {
  ㄲ: "ㄱ",
  ㄸ: "ㄷ",
  ㅃ: "ㅂ",
  ㅆ: "ㅅ",
  ㅉ: "ㅈ",
};
const HANGUL_LETTERS = [..."ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ"];
// 그림에는 한글 머리만 있다. 영문 · 숫자로 시작하는 브랜드는 한글 뒤 「A–Z」 · 「#」 머리로 둔다(남은 질문 35)
const LATIN_LETTER = "A–Z";
const OTHER_LETTER = "#";
const koCollator = new Intl.Collator("ko");

/** 2-5e 가나다 머리 글자: 한글이면 첫 글자의 초성(겹자음은 홑자음), 영문이면 「A–Z」, 그 밖은 「#」 */
export function brandIndexLetter(name: string): string {
  const first = toChosung(name.trim().normalize("NFC"))[0] ?? "";
  if (HANGUL_LETTERS.includes(first) || first in DOUBLE_CONSONANT)
    return DOUBLE_CONSONANT[first] ?? first;
  return /[a-z]/i.test(first) ? LATIN_LETTER : OTHER_LETTER;
}

/** 2-5e 브랜드 목록을 가나다 머리로 묶는다. 머리는 ㄱ~ㅎ · A–Z · # 순, 머리 안은 가나다순 */
export function groupBrandsByLetter<T extends { name: string }>(
  brands: T[],
): { letter: string; brands: T[] }[] {
  const order = [...HANGUL_LETTERS, LATIN_LETTER, OTHER_LETTER];
  const groups = new Map<string, T[]>();
  for (const brand of [...brands].sort((a, b) =>
    koCollator.compare(a.name, b.name),
  )) {
    const letter = brandIndexLetter(brand.name);
    groups.set(letter, [...(groups.get(letter) ?? []), brand]);
  }
  return order
    .filter((letter) => groups.has(letter))
    .map((letter) => ({ letter, brands: groups.get(letter)! }));
}

/**
 * 고른 판매처 칩 글자: 하나면 그 이름, 여럿이면 「CU 외 1」. 고르지 않았으면 「판매처」.
 * 여럿일 때 모양은 그림에 없어 임시로 정했다(남은 질문 32)
 */
export function sellerChipLabel(sellers: Seller[]): string {
  if (sellers.length === 0) return "판매처";
  const first = sellerLabel(sellers[0]);
  return sellers.length === 1 ? first : `${first} 외 ${sellers.length - 1}`;
}

/**
 * 순위 화면 주소(`/ranking/[code]`, 칩이나 대분류 코드). 기본 정렬 · 다이어트 목표 · 빈 필터는 적지 않는다.
 * 【최종】 메모: 고른 정렬 · 필터는 탭을 옮겨도 유지한다
 */
export function rankingHref(
  code: string,
  {
    sort,
    filters = NO_FILTERS,
  }: { sort: RankingSort; filters?: RankingFilters },
): string {
  const params = new URLSearchParams();
  if (sort !== DEFAULT_RANKING_SORT) params.set("sort", sort);
  writeFilterParams(params, filters);
  const query = params.toString();
  return `/ranking/${encodeURIComponent(code)}${query ? `?${query}` : ""}`;
}

/** 그 종류의 점수 높은 순 순위(3-9 · 2-4 「○○ 순위 보기」, 3-2 「같은 종류 순위 보기」 — UI 플랜 결정 기록 2026-12-22) */
export function scoreRankingHref(code: string): string {
  return rankingHref(code, { sort: "SCORE" });
}

// 술 · 영유아식 · 환자용 식품 · 분류 못 정함(1601~1604). 분류 목록에는 없지만 검색 · 제품 결과의 분류로는 온다
const HIDDEN_MAJOR = "16";

/**
 * 순위가 닫힌 칩 주소를 대신할 주소. 칩 코드 앞 2자리가 대분류 코드라(백엔드 `CategorySeeder`가 강제) 그 대분류 전체로,
 * 숨긴 대분류는 종류를 고르지 않은 순위로 보낸다. 없는 코드면 null(404)
 */
export function closedChipHref(
  majors: readonly { code: string }[],
  chipCode: string,
  picked: { sort: RankingSort; filters: RankingFilters },
): string | null {
  const majorCode = chipCode.slice(0, 2);
  if (findMajor(majors, majorCode)) return rankingHref(majorCode, picked);
  return majorCode === HIDDEN_MAJOR ? "/ranking" : null;
}

/**
 * 종류를 옮겼을 때 새 종류에 없는 칩을 푼다(SRCH_007 · SRCH_008 12-11). 판매처는 그대로 둔다.
 * 영양성분은 새 종류에서 숨김(85% 넘음 · 10개 미만)이면, 원재료는 새 종류의 시트에 없으면 알림 없이 풀고, 브랜드는 새 종류에 없으면 풀며
 * 「이 종류에 없는 브랜드라 풀었어요」를 띄우게 `brandReleased`를 돌려준다. 바뀐 것이 없으면 null
 */
export function pruneFilters(
  filters: RankingFilters,
  category: {
    /** 새 종류에서 숨기는 영양성분 칩. 모르면(못 받음) null — 그 탭은 그대로 둔다 */
    hiddenNutrients: readonly NutrientFilter[] | null;
    /** 새 종류의 브랜드 이름 전부. 모르면 null */
    brandNames: readonly string[] | null;
    /** 새 종류의 시트에 뜨는 원재료 칩 전부. 모르면 null */
    ingredientCodes: readonly IngredientChip[] | null;
  },
): { next: RankingFilters; brandReleased: boolean } | null {
  const nutrients = category.hiddenNutrients
    ? filters.nutrients.filter((n) => !category.hiddenNutrients!.includes(n))
    : filters.nutrients;
  const brands = category.brandNames
    ? filters.brands.filter((b) => category.brandNames!.includes(b))
    : filters.brands;
  const ingredients = category.ingredientCodes
    ? filters.ingredients.filter((c) => category.ingredientCodes!.includes(c))
    : filters.ingredients;
  const brandReleased = brands.length < filters.brands.length;
  if (
    !brandReleased &&
    nutrients.length === filters.nutrients.length &&
    ingredients.length === filters.ingredients.length
  )
    return null;
  return {
    next: { ...filters, nutrients, brands, ingredients },
    brandReleased,
  };
}
