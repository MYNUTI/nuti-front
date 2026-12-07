import { GRADE_BAND, toScore } from "@/app/to-card";
import type { ScoreBand } from "@/components/common/score-ring";
import type { Goal } from "@/lib/goal/types";
import type { HistoryGrade, HistoryItem } from "@/lib/history/types";
import type { GradeLetter } from "@/lib/product/types";

/** 4-1 기록 한 줄 */
export type HistoryRowItem = {
  /** 줄 키 · 즐겨찾기 키(상품 ID) */
  id: string;
  brand: string | null;
  name: string;
  image: string | null;
  /** null = 점수 없음(3-2 주소가 3-6을 그린다) */
  score: { value: number; band: ScoreBand } | null;
  href: string;
  /** 줄 아래 글자 링크(더 맞는 제품이 있으면 → 3-4 · 점수 없음 → 3-7) */
  more: { label: string; href: string } | null;
  saved: boolean;
  viewedAt: string;
};

/** 점수 고르기 시트의 구간 → 서버 등급 거르기(`grade`). 구간은 서버 등급을 그대로 옮긴 것이다(`GRADE_BAND`) */
export const BAND_GRADE: Record<ScoreBand, GradeLetter> = {
  1: "A",
  2: "B",
  3: "C",
  4: "D",
  5: "E",
};

export function bandGrades(band: ScoreBand | null): HistoryGrade[] {
  return band ? [BAND_GRADE[band]] : [];
}

/**
 * 기록 응답 한 줄 → 화면 줄. 점수 · 구간은 내 목표 기준이다.
 * 「더 맞는 제품 n개」는 서버가 같은 종류에 더 맞는 제품이 있다고 할 때(`better` AVAILABLE, C~E 등급)만 보인다.
 * 「영양성분표 찍고 점수 보기」는 점수가 없는 제품만, 점수를 매기지 않는 종류(`SCORE_EXCLUDED`)는 분석 요청을 서버가
 * 거절해(409) 뺀다
 */
export function toHistoryRow(item: HistoryItem, goal: Goal): HistoryRowItem {
  const { product } = item;
  const id = encodeURIComponent(product.id);
  const result = product.goals?.[goal] ?? null;
  const better = product.better;
  return {
    id: product.id,
    brand: product.brandLine,
    name: product.name,
    image: product.imageUrl,
    score: result && {
      value: toScore(result.score),
      band: GRADE_BAND[result.grade],
    },
    href: `/product/${id}`,
    more:
      result && better?.status === "AVAILABLE" && better.count > 0
        ? {
            label: `더 맞는 제품 ${better.count}개`,
            href: `/product/${id}/better`,
          }
        : !result && product.state !== "SCORE_EXCLUDED"
          ? {
              label: "영양성분표 찍고 점수 보기",
              href: `/contribute/label?product=${id}`,
            }
          : null,
    saved: product.saved,
    viewedAt: item.viewedAt,
  };
}
