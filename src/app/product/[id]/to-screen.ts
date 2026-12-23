import { API_GOAL, SCREEN_GOAL } from "@/app/my/goals";
import { GRADE_BAND, PHOTO_SIZE, toCardInput, toScore } from "@/app/to-card";
import type {
  Alternative,
  GoalResult,
  NutrientCode,
  NutrientRow,
  ProductResult as ApiProductResult,
} from "@/lib/product/types";

import type {
  BetterItem,
  ExcludedProduct,
  Goal,
  GoalView,
  NutrientValue,
  ProductResult,
} from "./model";

export { API_GOAL, GRADE_BAND, SCREEN_GOAL, toScore };

/** 디자인이 처음부터 보이는 줄 */
const MAIN_NUTRIENTS: readonly NutrientCode[] = [
  "CALORIES",
  "PROTEIN",
  "SUGAR",
];

/** 「영양성분 자세히 보기」로 펼치는 다섯 줄, 이 순서(RSLT_005 「펼치면 8줄」). 탄수화물 · 지방은 보이지 않는다 */
const MORE_NUTRIENTS: readonly NutrientCode[] = [
  "SATURATED_FAT",
  "TRANS_FAT",
  "CHOLESTEROL",
  "SODIUM",
  "DIETARY_FIBER",
];

const OTHER_GOAL: Record<Goal, Goal> = { diet: "muscle", muscle: "diet" };

export function toGoalView(result: GoalResult): GoalView {
  return {
    score: toScore(result.score),
    band: GRADE_BAND[result.grade],
    rank: result.rank && {
      categoryName: result.rank.categoryName,
      position: result.rank.rank,
      total: result.rank.total,
    },
    reasons: {
      good: result.goods.map((p) => p.text),
      bad: result.bads.map((p) => p.text),
    },
    badsNote: result.badsNote ?? null,
  };
}

function toNutrient(row: NutrientRow): NutrientValue {
  const amount = (a: NonNullable<NutrientRow["perServing"]>) => ({
    value: a.value,
    dvPercent: a.dvPercent,
    levelLabel: a.levelLabel,
  });
  return {
    key: row.nutrient,
    label: row.label,
    unit: row.unit,
    per100: amount(row.per100g),
    perServing: row.perServing && amount(row.perServing),
  };
}

function toPurchase(
  purchase: ApiProductResult["purchase"],
): Pick<ProductResult, "coupangUrl" | "coupangSoldOut" | "coupangPrice"> {
  if (purchase.matchType === "NONE" || purchase.url === null)
    return { coupangUrl: null, coupangSoldOut: false, coupangPrice: null };
  // 판매 상태를 확인하지 못했으면 서버가 가격을 숨기고 검색 결과 주소를 준다(품절과 같은 「쿠팡에서 찾아보기」, DATA_006).
  // 이름으로 찾은 예전 연결(NAME_SEARCH)도 「구매하기」를 쓰지 않는다(명세). 그린 화면이 없어 같은 모양을 빌린다(API 플랜 「남은 질문」)
  if (purchase.saleStatus === "UNKNOWN" || purchase.matchType === "NAME_SEARCH")
    return {
      coupangUrl: purchase.url,
      coupangSoldOut: true,
      coupangPrice: null,
    };
  const date = purchase.priceCheckedAt?.slice(0, 10) ?? null;
  // 다른 용량: 묶음 수를 읽었으면 「6개 묶음 · 1개당 2,150원」, 못 읽었으면 「다른 용량」만(판매가 없음, RSLT_009)
  if (purchase.matchType === "OTHER_SIZE")
    return {
      coupangUrl: purchase.url,
      coupangSoldOut: false,
      coupangPrice:
        purchase.bundleCount !== null &&
        purchase.unitPrice !== null &&
        date !== null
          ? {
              kind: "bundle",
              count: purchase.bundleCount,
              unitAmount: purchase.unitPrice,
              date,
            }
          : { kind: "otherSize" },
    };
  return {
    coupangUrl: purchase.url,
    coupangSoldOut: false,
    coupangPrice:
      purchase.price !== null && date !== null
        ? { kind: "single", amount: purchase.price, date }
        : null,
  };
}

/** 쿠팡 버튼 이벤트 `purchase_link_tap`의 속성(LOG_002). 가격 · 품절은 화면에 보인 모양을 따른다 */
export function toPurchaseTap(purchase: ApiProductResult["purchase"]) {
  const { coupangPrice, coupangSoldOut } = toPurchase(purchase);
  return {
    same_size: purchase.matchType === "EXACT",
    price_shown: coupangPrice != null && coupangPrice.kind !== "otherSize",
    sold_out: coupangSoldOut === true,
  };
}

/** 점수가 없는 더 맞는 제품은 서버가 주지 않지만, 타입상 올 수 있어 뺀다 */
export function toBetterItems(
  alternatives: readonly Alternative[],
  goal: Goal,
): BetterItem[] {
  return alternatives.flatMap(({ product, diffs }) => {
    const { score, band, ...card } = toCardInput(product, API_GOAL[goal]);
    if (score === null || band === null) return [];
    return [
      {
        ...card,
        score,
        band,
        diff: diffs
          .slice(0, 2)
          .map((d) => d.text)
          .join(", "),
      },
    ];
  });
}

/**
 * 화면은 「1개(40g)는 165kcal」처럼 이름과 양을 따로 쓴다. 성분표 글자(「1개(40g)」)에서 양을 떼어 이름만 남기고,
 * 양만 적혀 있으면(「40g」) 「1회 제공량」. 양을 못 읽은 제품은 1회 제공량으로 바꿔 볼 수 없어 null
 */
export function toServing(
  serving: ApiProductResult["serving"],
): ProductResult["nutrition"]["serving"] {
  if (!serving || serving.amount === null) return null;
  const label = serving.text
    .replace(/\(?\s*\d[\d.,]*\s*(kg|g|ml|l)\s*\)?/i, "")
    .trim();
  return { label: label || "1회 제공량", amount: serving.amount };
}

/** 점수가 없는 제품(`goals`가 null)은 3-2로 그릴 수 없어 null. 호출자가 3-6으로 보낸다 */
export function toScreenProduct(
  product: ApiProductResult,
  goal: Goal,
  alternatives: readonly Alternative[],
): ProductResult | null {
  if (!product.goals) return null;
  const mine = toGoalView(product.goals[API_GOAL[goal]]);
  const other = OTHER_GOAL[goal];
  const nutrients = product.nutrients.map(toNutrient);

  return {
    id: product.id,
    brand: product.brandLine,
    category: product.category?.name ?? "",
    categoryCode: product.category?.code ?? null,
    name: product.name,
    image: product.imageUrl
      ? { src: product.imageUrl, size: PHOTO_SIZE }
      : null,
    ...mine,
    goal,
    bodyFitKcal: product.bodyApplied ? product.kcalBand : null,
    daily: {
      percentLabel: product.dailyBasis.percentLabel,
      compareNote: product.dailyBasis.compareNote,
      mine: product.dailyBasis.type === "MY_DAILY",
    },
    patientFood: product.patientFoodNote !== null,
    preview: { [other]: toGoalView(product.goals[API_GOAL[other]]) },
    nutrition: {
      unit: product.basis === "100mL" ? "mL" : "g",
      serving: toServing(product.serving),
      main: MAIN_NUTRIENTS.flatMap(
        (code) => nutrients.find((n) => n.key === code) ?? [],
      ),
      more: MORE_NUTRIENTS.flatMap(
        (code) => nutrients.find((n) => n.key === code) ?? [],
      ),
    },
    better: toBetterItems(alternatives, goal),
    // 서버는 A · B면 더 높은 제품이 있어도 TOP이라 수(`count`)로 「가장 높아요」를 가린다
    topOfCategory:
      product.goals[API_GOAL[goal]].better.status === "TOP" &&
      product.goals[API_GOAL[goal]].better.count === 0,
    production:
      product.state === "ANALYZED" || product.state === "NO_SCORE"
        ? null
        : { label: product.stateLabel },
    ...toPurchase(product.purchase),
    saved: product.saved,
  };
}

/** 응답에 줄이 아예 없을 때 쓸 이름 · 단위(「표시 없음」으로 보인다) */
const NUTRIENT_FALLBACK: Record<NutrientCode, { label: string; unit: string }> =
  {
    CALORIES: { label: "칼로리", unit: "kcal" },
    CARBOHYDRATE: { label: "탄수화물", unit: "g" },
    SUGAR: { label: "당류", unit: "g" },
    DIETARY_FIBER: { label: "식이섬유", unit: "g" },
    PROTEIN: { label: "단백질", unit: "g" },
    FAT: { label: "지방", unit: "g" },
    SATURATED_FAT: { label: "포화지방", unit: "g" },
    TRANS_FAT: { label: "트랜스지방", unit: "g" },
    CHOLESTEROL: { label: "콜레스테롤", unit: "mg" },
    SODIUM: { label: "나트륨", unit: "mg" },
  };

/**
 * 점수를 매기지 않는 종류(`SCORE_EXCLUDED`) → 3-2 제품 결과(점수를 매기지 않는 종류, 【최종】 9846:19469).
 * 영양성분은 처음부터 8줄을 100g(100mL)당 값만 보인다. 평가 말 · % · 막대는 없다(성인 하루 기준과 비교하지 않음, 12-13 결정).
 * 서버가 생산 중단 라벨을 붙이지 않아(분류 판정이 먼저) 상태 글자도 없다
 */
export function toExcludedProduct(product: ApiProductResult): ExcludedProduct {
  return {
    id: product.id,
    brand: product.brandLine,
    category: product.category?.name ?? "",
    name: product.name,
    image: product.imageUrl
      ? { src: product.imageUrl, size: PHOTO_SIZE }
      : null,
    unit: product.basis === "100mL" ? "mL" : "g",
    nutrients: [...MAIN_NUTRIENTS, ...MORE_NUTRIENTS].map((code) => {
      const row = product.nutrients.find((n) => n.nutrient === code);
      return row
        ? {
            key: code,
            label: row.label,
            value: row.per100g.value,
            unit: row.unit,
          }
        : { key: code, ...NUTRIENT_FALLBACK[code], value: null };
    }),
    ...toPurchase(product.purchase),
    saved: product.saved,
  };
}

/**
 * 더 맞는 제품 페이지들을 하나로 잇는다. 서버는 offset 페이지라(`LIMIT · OFFSET`, 스냅샷 없음) 내려 보는 사이 새로 분석되거나
 * 점수가 바뀌면 같은 제품이 다음 페이지에 또 온다. 처음 받은 것만 둔다(4-1 · 4-4와 같다)
 */
export function joinAlternativePages(
  pages: readonly { items: readonly Alternative[] }[],
): Alternative[] {
  const seen = new Set<string>();
  return pages
    .flatMap((page) => page.items)
    .filter(({ product }) => {
      if (seen.has(product.id)) return false;
      seen.add(product.id);
      return true;
    });
}
