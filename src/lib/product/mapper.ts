import type { Goal } from "@/lib/goal/types";
import type {
  AlternativesDto,
  CompareDto,
  CompareItem,
  DailyBasisDto,
  CompareResult,
  AlternativesPage,
  BarcodeScan,
  GoalGrade,
  GoalGradeDto,
  GoalResult,
  GoalResultDto,
  ProductCardData,
  ProductCardDto,
  ProductCandidate,
  ProductCandidateDto,
  ProductResult,
  ProductResultDto,
  PurchaseLink,
  PurchaseLinkDto,
  ScanResultDto,
} from "@/lib/product/types";

// 배포 전 서버(백엔드 #103 이전)의 % 기준. 그때 `dvPercent`는 늘 1일 기준치였다
const DAILY_VALUE_BASIS: DailyBasisDto = {
  type: "DAILY_VALUE",
  kcal: 2000,
  percentLabel: "1일 기준치",
  compareNote: "1일 영양성분 기준치와 비교했어요",
};

export function toProductResult(dto: ProductResultDto): ProductResult {
  return {
    id: String(dto.productId),
    name: dto.name,
    brandLine: dto.brandLine,
    imageUrl: dto.imageUrl,
    state: dto.state,
    stateLabel: dto.stateLabel,
    category: dto.category,
    patientFoodNote: dto.patientFoodNote,
    serving: dto.serving,
    basis: dto.basis,
    kcalBand: dto.kcalBand,
    bodyApplied: dto.bodyApplied,
    dailyBasis: dto.dailyBasis ?? DAILY_VALUE_BASIS,
    goals: toGoals<GoalResult>(dto.goals),
    nutrients: dto.nutrients,
    purchase: toPurchaseLink(dto.purchase),
    saved: dto.saved,
    sourceNote: dto.sourceNote,
  };
}

export function toBarcodeScan(dto: ScanResultDto): BarcodeScan {
  switch (dto.outcome) {
    case "RESULT":
    case "NO_SCORE":
      return {
        outcome: dto.outcome,
        barcode: dto.barcode,
        product: toProductResult(dto.result),
      };
    case "MULTIPLE":
      return {
        outcome: "MULTIPLE",
        barcode: dto.barcode,
        candidates: dto.candidates.map(toCandidate),
      };
    case "CANDIDATE":
      // 백엔드는 후보를 늘 1개 준다. 비어 오면 후보 없이 바코드 이름만 아는 것과 같다
      return dto.candidates.length === 0
        ? {
            outcome: "NAME_ONLY",
            barcode: dto.barcode,
            knownName: dto.knownName,
          }
        : {
            outcome: "CANDIDATE",
            barcode: dto.barcode,
            candidate: toCandidate(dto.candidates[0]),
            knownName: dto.knownName,
          };
    case "NAME_ONLY":
      return {
        outcome: "NAME_ONLY",
        barcode: dto.barcode,
        knownName: dto.knownName,
      };
    // 서버가 결과 종류를 더하면(12-9의 `CANDIDATE` · `NAME_ONLY`처럼) 화면이 「불러오지 못했어요」에 갇히지 않게
    // 미등록으로 본다. 아직 보여 줄 수 없는 제품이라 3-6 기본 시트(요청하기 · 성분표 찍기 · 이름으로 찾기)가 맞다
    default:
      return { outcome: "NOT_FOUND", barcode: dto.barcode };
  }
}

export function toProductCard(dto: ProductCardDto): ProductCardData {
  return {
    id: String(dto.productId),
    name: dto.name,
    brandLine: dto.brandLine,
    imageUrl: dto.imageUrl,
    state: dto.state,
    stateLabel: dto.stateLabel,
    goals: toGoals<GoalGrade>(dto.goals),
    tags: dto.tagDetails,
    sortValue: dto.sortValue ?? null,
    better: dto.better ?? null,
    saved: dto.saved,
  };
}

export function toAlternativesPage(dto: AlternativesDto): AlternativesPage {
  return {
    current: toProductCard(dto.current),
    goal: dto.goal,
    kcalBand: dto.kcalBand,
    total: dto.total,
    hasNext: dto.hasNext,
    nextRank: dto.nextRank ?? false,
    items: dto.items.map(({ product, diffs }) => ({
      product: toProductCard(product),
      diffs,
    })),
  };
}

// 서버는 두 목표를 함께 주거나(점수 있음) 빈 배열을 준다. 한 목표만 오면 다른 목표의 점수를 지어낼 수
// 없으니 점수 없음으로 본다
function toGoals<T extends GoalResultDto | GoalGradeDto>(
  dtos: T[],
): Record<Goal, T> | null {
  const weightLoss = dtos.find((g) => g.goal === "WEIGHT_LOSS");
  const muscleGain = dtos.find((g) => g.goal === "MUSCLE_GAIN");
  if (!weightLoss || !muscleGain) return null;
  return { WEIGHT_LOSS: weightLoss, MUSCLE_GAIN: muscleGain };
}

function toPurchaseLink(dto: PurchaseLinkDto): PurchaseLink {
  return {
    matchType: dto.matchType,
    url: dto.url ?? null,
    saleStatus: dto.saleStatus ?? null,
    price: dto.price ?? null,
    per100Price: dto.per100Price ?? null,
    per100Unit: dto.per100Unit ?? null,
    bundleCount: dto.bundleCount ?? null,
    unitPrice: dto.unitPrice ?? null,
    priceCheckedAt: dto.priceCheckedAt ?? null,
    priceStale: dto.priceStale ?? false,
    isAd: dto.isAd,
    adNotice: dto.adNotice ?? null,
  };
}

function toCandidate({
  productId,
  ...rest
}: ProductCandidateDto): ProductCandidate {
  return { id: String(productId), ...rest };
}

export function toCompareResult(dto: CompareDto): CompareResult {
  return {
    items: dto.items.map((item): CompareItem => ({
      product: toProductCard(item.product),
      // 배포 전 서버는 이 필드가 없다
      category: item.category ?? null,
      serving: item.serving,
      basis: item.basis,
      nutrients: item.nutrients,
    })),
    missingIds: (dto.missingIds ?? []).map(String),
  };
}
