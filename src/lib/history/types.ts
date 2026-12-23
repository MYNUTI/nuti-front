/**
 * 최근 본 제품 API의 DTO(서버 필드 그대로)와 화면 모델.
 * 기준: 배포 Swagger(2026-12-01)와 백엔드 `origin/main` `e013826`의 `HistoryResponse`, `ViewHistoryService.list`.
 * 날짜는 타임존 없는 한국 시각 ISO 문자열(`yyyy-MM-ddTHH:mm:ss`)이다.
 */
import type { Goal } from "@/lib/goal/types";
import type {
  GradeLetter,
  ProductCardData,
  ProductCardDto,
  ProductViewSource,
} from "@/lib/product/types";

/** 등급 거르기 값. 요청 목표 기준 A~E, 점수가 없는 제품은 NONE */
export type HistoryGrade = GradeLetter | "NONE";

// ── DTO ──────────────────────────────────────────────────────────────────────

/**
 * `GET /me/history`. 제품별로 묶어 마지막으로 본 순(같은 제품은 한 줄). 비활성 제품은 빠지고 단종 · 생산 중단은
 * 상태로 남는다. 카드의 태그 · `better`는 요청한 `goal` 기준이다. `page`는 0부터
 */
export type HistoryPageDto = {
  goal: Goal;
  kcalBand: number;
  grades: HistoryGrade[];
  /** 거른 뒤 서로 다른 제품 수 */
  total: number;
  page: number;
  size: number;
  hasNext: boolean;
  items: {
    product: ProductCardDto;
    /** 마지막으로 본 시각 */
    viewedAt: string;
    /** 마지막으로 들어온 경로 */
    source: ProductViewSource | "BARCODE";
    /** 이 제품을 본 횟수 */
    viewCount: number;
  }[];
};

// ── 화면 모델 ────────────────────────────────────────────────────────────────

export type HistoryItem = {
  product: ProductCardData;
  /** 마지막으로 본 시각. 한국 시각(`+09:00`)을 붙인 ISO 문자열이라 어느 시간대에서 읽어도 같은 때다 */
  viewedAt: string;
};

export type HistoryPage = {
  items: HistoryItem[];
  total: number;
  hasNext: boolean;
};
