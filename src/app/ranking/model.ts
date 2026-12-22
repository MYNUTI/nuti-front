/*
 * 2-2 점수 순위 · 2-5 필터의 화면 모델. 순위 제품 · 분류 · 개수는 랭킹 API(`@/lib/ranking`)의 화면 모델을 그대로 쓰고,
 * 필터는 화면이 주소와 시트에서 늘 네 탭을 다 다루도록 빈 배열을 채운 모양으로 둔다.
 */
import type {
  IngredientChip,
  NutrientFilter,
  RankingSort as ApiRankingSort,
  Seller,
} from "@/lib/ranking/types";

export type {
  IngredientChip,
  NutrientFilter,
  RankedProduct,
  RankingChip,
  RankingCoverage,
  RankingGoal,
  RankingMajor,
  Seller,
} from "@/lib/ranking/types";

export type RankingSort = ApiRankingSort;

/** 필터. 탭끼리는 AND, 탭 안 값끼리는 OR */
export type RankingFilters = {
  sellers: Seller[];
  /** 브랜드 줄 이름 그대로(「제조 ○○」 포함) */
  brands: string[];
  nutrients: NutrientFilter[];
  /** 원재료 칩(백엔드 #106). 「무○○」끼리는 AND, 「포함」 칩은 같은 칸 안에서만 OR이고 칸끼리는 AND — 서버가 거른다 */
  ingredients: IngredientChip[];
};

export const NO_FILTERS: RankingFilters = {
  sellers: [],
  brands: [],
  nutrients: [],
  ingredients: [],
};

/**
 * 백엔드 `IngredientChip`의 라벨(선언 순서 = 화면 순서). 서버 응답 없이 칩 이름을 그릴 때(2-2 칩 줄 · 요약 줄 ·
 * 0건 제목) 쓴다. 시트의 칩 · 기준 글은 서버 응답(`ingredients`)을 쓴다
 */
export const INGREDIENT_CHIPS: { code: IngredientChip; label: string }[] = [
  { code: "WHEY", label: "유청" },
  { code: "WPI", label: "분리유청(WPI)" },
  { code: "SOY_PROTEIN", label: "대두" },
  { code: "MILK_PROTEIN", label: "우유 단백" },
  { code: "PEA_PROTEIN", label: "완두" },
  { code: "NO_SWEETENER", label: "무감미료" },
  { code: "NO_SUGAR", label: "무설탕" },
  { code: "NO_ASPARTAME", label: "무아스파탐" },
  { code: "NO_SACCHARIN", label: "무사카린" },
  { code: "NO_ERYTHRITOL", label: "무에리스리톨" },
  { code: "NO_MALTITOL", label: "무말티톨" },
  { code: "STEVIA", label: "스테비아" },
  { code: "ALLULOSE", label: "알룰로스" },
  { code: "XYLITOL", label: "자일리톨" },
  { code: "NO_PRESERVATIVE", label: "무보존료" },
  { code: "NO_TAR_COLOR", label: "무타르색소" },
  { code: "NO_COLOR_FIXATIVE", label: "무발색제" },
  { code: "NO_MSG", label: "무MSG" },
  { code: "NO_PALM_OIL", label: "무팜유" },
  { code: "NO_SHORTENING", label: "무쇼트닝·마가린" },
  { code: "ORGANIC", label: "유기농" },
];

/** 감미료 「포함」 줄. 「무감미료」와 같이 고르면 늘 0개라 나중에 누른 쪽만 남긴다(【최종】 10030:18334) */
export const SWEETENER_INCLUDED: readonly IngredientChip[] = [
  "STEVIA",
  "ALLULOSE",
  "XYLITOL",
];

/**
 * 백엔드 `FilterChip`의 라벨 · 기준 글(필터 시트 `nutrients[].label` · `rule`). 칩 순서와 기준 글을 서버 응답 없이
 * 그릴 때(필터 칩 줄 · 첫 화면 필터 시트) 쓴다
 */
export const NUTRIENT_CHIPS: {
  code: NutrientFilter;
  label: string;
  rule: string;
}[] = [
  { code: "LOW_SUGAR", label: "저당", rule: "당류 5g(음료 2.5g) 미만" },
  { code: "ZERO_SUGAR", label: "제로 슈거", rule: "당류 0.5g 미만" },
  { code: "LOW_CALORIE", label: "저칼로리", rule: "40kcal(음료 20kcal) 미만" },
  {
    code: "ZERO_CALORIE",
    label: "제로 칼로리",
    rule: "음료 100mL당 4kcal 미만",
  },
  {
    code: "HIGH_PROTEIN",
    label: "고단백",
    rule: "단백질 11g(음료 5.5g) 이상, 또는 100kcal당 5.5g 이상",
  },
  { code: "LOW_FAT", label: "저지방", rule: "지방 3g(음료 1.5g) 미만" },
];

/** 대분류 코드(2자리)인지, 칩 코드인지 분류 목록에서 찾는다 */
export function findMajor<T extends { code: string }>(
  majors: readonly T[],
  code: string,
): T | null {
  return majors.find((m) => m.code === code) ?? null;
}

export function majorOf<T extends { chips: { code: string }[] }>(
  majors: readonly T[],
  chipCode: string,
): T | null {
  return majors.find((m) => m.chips.some((c) => c.code === chipCode)) ?? null;
}
