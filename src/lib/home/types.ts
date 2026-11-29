/**
 * 홈 API의 DTO(서버 필드 그대로)와 화면 모델. 기준: 백엔드 `origin/main`(1a67aff)의 `HomeResponse`(v3 SRCH_006).
 */
import type { RankingMajorDto, SellerCountDto } from "@/lib/ranking/types";

/** `GET /home`. 식별(익명 ID · 계정)마다 다르다 */
export type HomeDto = {
  /** 최근 본 제품 수(제품 기준). 소유자가 없으면 0 — 0이면 첫 방문 구성 */
  viewedCount: number;
  /** 내가 넣은 분석 요청 수 */
  requestCount: number;
  /** 대분류 15개 전부(칩은 순위가 열린 것만) */
  majors: RankingMajorDto[];
  /** 판매처별 순위 대상 제품 수 */
  sellers: SellerCountDto[];
};

/** 홈이 지금 쓰는 값만. 종류 격자 · 판매처 칸은 디자인 글자 · 그림이 고정이라 화면 목록을 쓴다 */
export type Home = {
  viewedCount: number;
};
