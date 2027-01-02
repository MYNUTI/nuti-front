/**
 * 상품 API의 DTO(서버 필드 그대로)와 화면 모델.
 * 기준: 배포 Swagger(2026-12-23)의 필수 · null · 허용값. 바코드 조회와 상세가 같은 결과 모양(`ProductResultResponse`)을
 * 쓴다. Swagger에서 필수가 아닌 필드는 null일 때 키가 빠져 선택 속성으로 둔다
 */

import type { Goal } from "@/lib/goal/types";

/**
 * v3 전 상태 값. 저장·검색 DTO가 아직 쓴다(API v3 동기화 13-3에서 그 도메인을 고칠 때 지운다).
 * @deprecated 상품 결과는 `ProductState`를 쓴다
 */
export type ProductStatus = "ANALYZED" | "INSUFFICIENT";

export type GradeLetter = "A" | "B" | "C" | "D" | "E";

/**
 * 점수 제외 · 점수 없음 · 분석 완료 · 생산 중단 · 재고 판매 중 · 단종.
 * 점수 제외(술 · 영유아식 · 환자용 등 점수를 매기지 않는 종류)는 백엔드 `1ddb9b4` 뒤에 생겼다(12-5 확인)
 */
export type ProductState =
  | "SCORE_EXCLUDED"
  | "NO_SCORE"
  | "ANALYZED"
  | "PRODUCTION_STOPPED"
  | "STOCK_REMAINING"
  | "DISCONTINUED";

/** 성분표 한 줄의 성분. 화면 순서는 서버가 준 순서다 */
export type NutrientCode =
  | "CALORIES"
  | "CARBOHYDRATE"
  | "SUGAR"
  | "DIETARY_FIBER"
  | "PROTEIN"
  | "FAT"
  | "SATURATED_FAT"
  | "TRANS_FAT"
  | "CHOLESTEROL"
  | "SODIUM";

/** 등급에 쓰는 성분 8종. 탄수화물 · 지방은 성분표에만 온다 */
export type GradedNutrientCode = Exclude<NutrientCode, "CARBOHYDRATE" | "FAT">;

/** 성분 값의 단위 */
export type NutrientUnit = "kcal" | "g" | "mg";

/** 용량의 단위 */
export type AmountUnit = "g" | "mL";

/** 100g(음료 100mL)당 값의 단계. 적은 편 · 보통 · 많은 편 */
export type NutrientLevel = "LOW" | "MEDIUM" | "HIGH";

/** 목표에서 이 성분이 좋은지 나쁜지. 등급에 쓰는 8종에만 온다 */
export type NutrientTone = "GOOD" | "BAD" | "NEUTRAL";

/**
 * 더 맞는 제품: 이미 A·B / 같은 중분류에 더 높은 점수 `count`개 / C~E인데 후보 없음 / 단종 · 생산 중단 제품이 같은 종류
 * 1위라 다음 순위 제품 `count`개(RSLT_010, 백엔드 #103)
 */
export type BetterChoiceStatus = "TOP" | "AVAILABLE" | "NONE" | "NEXT_RANK";

/**
 * 구매 줄 문구를 정한다. EXACT 같은 용량(판매가), OTHER_SIZE 다른 용량(묶음이면 1개당 값, 판매가 없음),
 * NAME_SEARCH 용량을 확인하지 못한 예전 연결(검색 결과, 「구매하기」 금지), NONE 링크 없음.
 * OTHER_SIZE는 백엔드 `1ddb9b4` 뒤에 생겼다(12-5 확인, 배포 Swagger 2026-11-28)
 */
export type PurchaseMatchType = "EXACT" | "OTHER_SIZE" | "NAME_SEARCH" | "NONE";

/** 판매 중 · 판매 상태를 확인하지 못함(가격을 숨기고 링크는 그 제품 이름의 쿠팡 검색 결과) */
export type SaleStatus = "ON_SALE" | "UNKNOWN";

/** 상세 조회의 `source` query. 서버가 최근 본 제품에 들어온 경로로 남긴다 */
export type ProductViewSource =
  | "SEARCH"
  | "RANKING"
  | "HOME"
  | "HISTORY"
  | "SAVED"
  | "ALTERNATIVE"
  | "COMPARE"
  | "OTHER";

// ── DTO ──────────────────────────────────────────────────────────────────────
// `ProductResultResponse`는 null 필드도 키를 보낸다(`@JsonInclude` 없음). `PurchaseLinkResponse`는
// `@JsonInclude(NON_NULL)` 필드만 null일 때 키를 빼 선택 속성으로 둔다

export type AmountDto = {
  /** 값이 없으면 null(0과 구분) */
  value: number | null;
  /** `dailyBasis` 기준 %(내 몸에 맞춘 사람은 내 하루 기준). 1일 기준치가 없는 트랜스지방은 1일 기준치일 때만 null */
  dvPercent: number | null;
  level: NutrientLevel | null;
  levelLabel: string | null;
};

export type NutrientRowDto = {
  nutrient: NutrientCode;
  label: string;
  unit: NutrientUnit;
  per100g: AmountDto;
  /** 1회 제공량 값이 없으면 null */
  perServing: AmountDto | null;
  /** 100g 값이 없음 → 화면은 「표시 없음」 */
  missing: boolean;
  /** 목표별 좋고 나쁨. 등급에 쓰는 8종만, 점수가 없으면 null */
  tones: Partial<Record<Goal, NutrientTone>> | null;
};

export type PointDto = {
  nutrient: GradedNutrientCode;
  text: string;
  missing: boolean;
  note: string | null;
};

export type BetterChoiceDto = { status: BetterChoiceStatus; count: number };

/**
 * 종류 안 순위 줄(「프로틴바·간식 48개 중 12위」, RSLT_003). 점수가 같으면 같은 순위(1, 1, 3).
 * `categoryName`은 제품의 중분류 이름(`category.name`과 같다). `total`은 그 칩에 보이는 제품 수라 같이 보이는 곳의
 * 다른 중분류 제품도 센다.
 * 백엔드 `e013826`에서 확인했다(배포 Swagger 2026-12-01)
 */
export type RankDto = {
  categoryName: string;
  total: number;
  rank: number;
  text: string;
};

export type GoalResultDto = {
  goal: Goal;
  goalLabel: string;
  /** 0~100 */
  score: number;
  grade: GradeLetter;
  /** 매우 높음 · 높음 · 중간 · 낮음 · 매우 낮음(CORE_003, 백엔드 `e013826`) */
  label: string;
  /** 한 줄 해석 */
  summary: string;
  goods: PointDto[];
  bads: PointDto[];
  /** 아쉬운 점이 없을 때만 「이 목표에서 아쉬운 점이 없어요」 */
  badsEmptyText: string | null;
  /**
   * 아쉬운 점 칩 아래 작은 글. 내 몸에 맞춘 사람인데 점수가 낮음 이하이고 내 하루 기준 아쉬운 점이 없어 1일 기준치로 다시
   * 골랐을 때만 「1일 영양성분 기준치로 본 아쉬운 점이에요」(CORE_008, 백엔드 #103 `4862929`)
   */
  badsNote: string | null;
  better: BetterChoiceDto;
  /** 순위가 닫힌 종류(분석 완료 300개 미만)이거나 순위 대상이 아니면 null */
  rank: RankDto | null;
};

export type PurchaseLinkDto = {
  /** 링크가 있을 때 */
  vendor?: "COUPANG";
  url?: string;
  matchType: PurchaseMatchType;
  /** 링크가 있을 때 */
  saleStatus?: SaleStatus;
  /** EXACT일 때 판매가 */
  price?: number;
  /** EXACT일 때 100g(mL)당 값. 쿠팡 상품명에 1개 용량 · 개수가 다 적혔을 때만 */
  per100Price?: number;
  /** `per100Price`의 단위 */
  per100Unit?: AmountUnit;
  /** OTHER_SIZE일 때 쿠팡 상품명에서 읽은 묶음 수 */
  bundleCount?: number;
  /** 1개당 값(판매가 ÷ 개수). EXACT · OTHER_SIZE에서 개수가 적혔을 때만 */
  unitPrice?: number;
  /** price나 unitPrice가 있을 때 — 「○월 ○일 기준」 */
  priceCheckedAt?: string;
  /** priceCheckedAt이 있을 때 — 조회한 지 24시간이 지났으면 true */
  priceStale?: boolean;
  isAd: boolean;
  /** 구매 버튼 바로 옆에 둘 광고 고지(링크가 있을 때) */
  adNotice?: string;
};

/**
 * 성분 %(`dvPercent`) · 평가 말 · 아쉬운 점의 기준(RSLT_005 · CORE_008 11-30). 내 몸에 맞춘 사람은 내 하루 기준, 그 밖은
 * 1일 기준치. 점수와는 상관없다
 */
export type DailyBasisDto = {
  type: "DAILY_VALUE" | "MY_DAILY";
  /** 1일 기준치는 2,000, 내 하루 기준은 칼로리 구간 */
  kcal: number;
  /** 성분 줄 「(○○의 n%)」의 ○○ — 「1일 기준치」 | 「내 하루 기준」 */
  percentLabel: string;
  /** 펼친 영양성분 아래 줄 — 「1일 영양성분 기준치와 비교했어요」 | 「내 하루 기준(2,500kcal)과 비교했어요」 */
  compareNote: string;
};

/** 제품의 중분류. 코드 없이 등록된 예전 분류는 `code`가 null이다(백엔드 `Category.code`) */
export type ProductCategoryDto = { code: string | null; name: string };

/** `GET /products/{productId}`, 바코드 조회의 `result` */
export type ProductResultDto = {
  productId: number;
  name: string;
  /** 브랜드, 없으면 「제조 ○○」 */
  brandLine: string | null;
  imageUrl: string | null;
  state: ProductState;
  stateLabel: string;
  /** 분류가 없으면 null */
  category: ProductCategoryDto | null;
  /** 마시는 환자용 균형영양식이면 「환자용 식품이에요」 */
  patientFoodNote: string | null;
  /**
   * 1회 제공량이 없으면 null. text는 성분표에 적힌 그대로(「1개(40g)」), 거기서 양을 못 읽으면 amount·unit이 null이다
   * (백엔드 `ServingSize.parse`)
   */
  serving: {
    text: string;
    amount: number | null;
    unit: AmountUnit | null;
  } | null;
  basis: "100g" | "100mL";
  /** 감량 점수에 쓴 하루 칼로리 구간 */
  kcalBand: number;
  /** 저장한 몸 정보로 구간을 정했는가 — 「내 몸에 맞춤」(구간이 2,000이어도 몸 정보로 정했으면 true, 백엔드 PR #100) */
  bodyApplied: boolean;
  /** 성분 % · 평가 말 · 아쉬운 점의 기준(백엔드 #103) */
  dailyBasis: DailyBasisDto;
  /** 점수가 없으면 null */
  gradeVersion: string | null;
  /** 두 목표. 점수가 없으면 빈 배열 */
  goals: GoalResultDto[];
  nutrients: NutrientRowDto[];
  purchase: PurchaseLinkDto;
  saved: boolean;
  sourceNote: string | null;
};

export type ProductCandidateDto = {
  productId: number;
  name: string;
  brandLine: string | null;
  imageUrl: string | null;
  state: ProductState;
  stateLabel: string;
};

/** 목록 카드의 목표별 점수·등급 */
export type GoalGradeDto = {
  goal: Goal;
  /** 0~100 */
  score: number;
  grade: GradeLetter;
  label: string;
};

/** 카드 태그 한 개. GOOD 좋은 점 · BAD 아쉬운 점(분홍) */
export type CardTagDto = { text: string; type: "GOOD" | "BAD" };

/** 영양소 정렬일 때만 온다. `text`는 「100g당 단백질 21g」 */
export type SortValueDto = {
  nutrient: "CALORIES" | "PROTEIN" | "SUGAR";
  value: number;
  unit: "kcal" | "g";
  basis: "100g" | "100mL";
  text: string;
};

/**
 * 목록 카드 한 장. 검색·랭킹·최근 본 제품·즐겨찾기·더 맞는 제품이 같은 모양을 쓴다.
 * `sortValue`·`better`는 `@JsonInclude(NON_NULL)`이라 없으면 키가 빠진다
 */
export type ProductCardDto = {
  productId: number;
  name: string;
  brandLine: string | null;
  imageUrl: string | null;
  state: ProductState;
  stateLabel: string;
  /** 두 목표의 점수·등급. 점수가 없으면 빈 배열 */
  goals: GoalGradeDto[];
  /** 요청 목표 기준 카드 태그 글(최대 3개, 좋은 점 먼저 · 아쉬운 점 1개는 맨 뒤). 좋고 나쁨은 `tagDetails`에 있다 */
  tags: string[];
  /** `tags`와 같은 순서로 태그마다 좋고 나쁨. 백엔드 `e013826`에서 확인했다 */
  tagDetails: CardTagDto[];
  sortValue?: SortValueDto;
  /** 최근 본 제품·즐겨찾기·결과에서만 온다 */
  better?: BetterChoiceDto;
  saved: boolean;
};

/** 후보 − 지금 제품, 100g(음료 100mL)당. 예 「칼로리 −29kcal」 */
export type AlternativeDiffDto = {
  nutrient: GradedNutrientCode;
  label: string;
  unit: NutrientUnit;
  diff: number;
  text: string;
};

/**
 * `GET /products/{productId}/alternatives`. 같은 중분류에서 요청 목표 점수가 더 높은 제품(분석 완료·생산 중),
 * 점수 높은 순. 지금 제품에 점수나 중분류가 없으면 `items`가 빈 배열. `page`는 0부터
 */
export type AlternativesDto = {
  current: ProductCardDto;
  goal: Goal;
  kcalBand: number;
  total: number;
  page: number;
  size: number;
  hasNext: boolean;
  /** 지금 제품이 단종 · 생산 중단이고 같은 종류 1위라 더 높은 제품 대신 다음 순위 제품을 준다(백엔드 #103) */
  nextRank: boolean;
  items: { product: ProductCardDto; diffs: AlternativeDiffDto[] }[];
};

/** 바코드에 등록된 제품명 · 회사(운영자가 넣은 바코드 이름 목록). 회사는 없을 수 있다 */
export type KnownNameDto = { name: string; company: string | null };

/**
 * `GET /products/compare`. 서로 다른 2~4개를 요청 순서대로. 카드(두 목표 점수 · 등급) + 1회 제공량 + 성분표 10줄.
 * 조회수 · 최근 본 기록을 남기지 않는다. 개수가 맞지 않으면 400 `INVALID_QUERY_PARAM`. 없거나 비활성인 제품은 `items`에서
 * 빼고 `missingIds`로 알려 준다(남은 제품이 1개 이하여도 200). 기준: 백엔드 `origin/main` `454fbf0`(PR #100)의 `CompareResponse`
 */
export type CompareDto = {
  goal: Goal;
  kcalBand: number;
  items: {
    product: ProductCardDto;
    /** 중분류. 분류가 없으면 null(백엔드 #103 `4862929`) */
    category: ProductCategoryDto | null;
    /** 1회 제공량이 없으면 null */
    serving: ProductResultDto["serving"];
    basis: "100g" | "100mL";
    nutrients: NutrientRowDto[];
  }[];
  /** 요청했지만 없어진(없는 · 비활성) 제품 ID */
  missingIds: number[];
};

/**
 * `GET /products/barcode/{barcode}`. 미등록도 200(`NOT_FOUND`)이다. 체크섬이 틀리면 400
 * `BARCODE_CHECKSUM_INVALID`. `barcode`는 서버가 13자리로 정규화한 값이다.
 * `CANDIDATE` · `NAME_ONLY` · `knownName`은 백엔드 `e013826`에서 확인했다(배포 Swagger 2026-12-01)
 */
export type ScanResultDto =
  | {
      /** RESULT: 점수 있는 제품 하나. NO_SCORE: 성분 7가지 중 빠진 것이 있어 `goals`가 빈 배열 */
      outcome: "RESULT" | "NO_SCORE";
      barcode: string;
      result: ProductResultDto;
      candidates: null;
      knownName: null;
    }
  | {
      /** 바코드에 제품이 둘 이상. 고른 뒤 상세를 조회한다 */
      outcome: "MULTIPLE";
      barcode: string;
      result: null;
      candidates: ProductCandidateDto[];
      knownName: null;
    }
  | {
      /** 우리 제품에 없는 바코드인데 바코드 이름과 비슷한 같은 회사 제품이 있다(「이 제품인가요?」). 후보는 1개 */
      outcome: "CANDIDATE";
      barcode: string;
      result: null;
      candidates: ProductCandidateDto[];
      knownName: KnownNameDto;
    }
  | {
      /** 우리 제품에 없고 비슷한 후보도 없지만 바코드 이름을 안다. 서버가 새 제품 요청을 자동 등록한다 */
      outcome: "NAME_ONLY";
      barcode: string;
      result: null;
      candidates: null;
      knownName: KnownNameDto;
    }
  | {
      outcome: "NOT_FOUND";
      barcode: string;
      result: null;
      candidates: null;
      knownName: null;
    };

/**
 * `POST /products/barcode/{barcode}/picks` 입력. `CONFIRM`: 「이 제품인가요?」에 맞아요(또는 「아니에요」 · 3-6 시트 「이름으로 찾기」 → 검색에서 고른 제품),
 * `MULTIPLE`: 바코드에 제품이 여러 개일 때 고른 제품. 서버가 기기(계정)마다 기억해 다음 스캔부터 바로 결과를 연다.
 * 서로 다른 2명이 같은 제품을 고르면 운영 확인 대기에 올리고, `CONFIRM`이면 바코드를 그 제품에 바로 잇는다(`linked`).
 * 비로그인 가능. 기준: 백엔드 `origin/main` `2bcd4f4` `BarcodePickController` · 배포 Swagger(2026-12-19)
 */
export type BarcodePickRequestDto = {
  productId: number;
  kind: "CONFIRM" | "MULTIPLE";
};

export type BarcodePickDto = {
  barcode: string;
  productId: number;
  linked: boolean;
  /** 알림 문장(「알려 줘서 고마워요. 확인되면 다음부터 바로 나와요.」) */
  message: string;
};

// ── 화면 모델 ────────────────────────────────────────────────────────────────

export type Amount = AmountDto;
export type NutrientRow = NutrientRowDto;
export type Point = PointDto;
export type GoalResult = GoalResultDto;

export type PurchaseLink = {
  matchType: PurchaseMatchType;
  url: string | null;
  /** 링크가 없으면 null */
  saleStatus: SaleStatus | null;
  price: number | null;
  per100Price: number | null;
  per100Unit: AmountUnit | null;
  bundleCount: number | null;
  unitPrice: number | null;
  priceCheckedAt: string | null;
  priceStale: boolean;
  isAd: boolean;
  adNotice: string | null;
};

export type ProductResult = {
  /** 상세 경로(`/product/[id]`)가 문자열이라 문자열로 바꾼다 */
  id: string;
  name: string;
  brandLine: string | null;
  imageUrl: string | null;
  state: ProductState;
  stateLabel: string;
  category: ProductCategoryDto | null;
  patientFoodNote: string | null;
  serving: ProductResultDto["serving"];
  basis: "100g" | "100mL";
  kcalBand: number;
  bodyApplied: boolean;
  dailyBasis: DailyBasisDto;
  /** 목표별 결과. 점수가 없는 제품은 null이라, 점수를 꺼내려면 null 처리를 거쳐야 한다 */
  goals: Record<Goal, GoalResult> | null;
  nutrients: NutrientRow[];
  purchase: PurchaseLink;
  saved: boolean;
  sourceNote: string | null;
};

export type ProductCandidate = Omit<ProductCandidateDto, "productId"> & {
  id: string;
};

export type KnownName = KnownNameDto;
export type CardTag = CardTagDto;
export type GoalGrade = GoalGradeDto;
export type SortValue = SortValueDto;
export type BetterChoice = BetterChoiceDto;
export type AlternativeDiff = AlternativeDiffDto;

/** 목록 카드. UI 부품 `ProductCard`와 이름이 겹치지 않게 `Data`를 붙인다 */
export type ProductCardData = {
  id: string;
  name: string;
  brandLine: string | null;
  imageUrl: string | null;
  state: ProductState;
  stateLabel: string;
  /** 목표별 점수·등급. 점수가 없는 제품은 null */
  goals: Record<Goal, GoalGrade> | null;
  /** 카드 태그(서버 순서). BAD는 아쉬운 점이라 분홍으로 그린다 */
  tags: CardTag[];
  sortValue: SortValue | null;
  better: BetterChoice | null;
  saved: boolean;
};

export type Alternative = {
  product: ProductCardData;
  diffs: AlternativeDiff[];
};

/** 더 맞는 제품 한 페이지 */
export type AlternativesPage = {
  current: ProductCardData;
  goal: Goal;
  kcalBand: number;
  total: number;
  hasNext: boolean;
  /** 더 높은 제품 대신 다음 순위 제품이다(단종 1위) */
  nextRank: boolean;
  items: Alternative[];
};

export type BarcodeScan =
  | { outcome: "RESULT" | "NO_SCORE"; barcode: string; product: ProductResult }
  | { outcome: "MULTIPLE"; barcode: string; candidates: ProductCandidate[] }
  | {
      outcome: "CANDIDATE";
      barcode: string;
      candidate: ProductCandidate;
      knownName: KnownName;
    }
  | { outcome: "NAME_ONLY"; barcode: string; knownName: KnownName }
  | { outcome: "NOT_FOUND"; barcode: string };

/** 비교 한 제품 */
export type CompareItem = {
  product: ProductCardData;
  category: ProductCategoryDto | null;
  serving: ProductResult["serving"];
  basis: "100g" | "100mL";
  nutrients: NutrientRow[];
};

export type CompareResult = {
  items: CompareItem[];
  /** 없어진 제품 ID — 비교함에서 그 제품만 지운다 */
  missingIds: string[];
};
