import { toScore } from "@/app/to-card";
import type { ScoreBand } from "@/components/common/score-ring";
import type { RankedProduct } from "@/lib/ranking/types";

/** 3-6 「같은 종류에서 점수가 있는 제품」 한 줄 */
export type SimilarProduct = {
  id: string;
  brand: string | null;
  name: string;
  image: string | null;
  score: { value: number; band: ScoreBand };
  /** 이름 아래 한 줄. 없으면 줄을 뺀다 */
  meta: string | null;
};

/**
 * 랭킹 순위 → 3-6 줄. 그 목표 점수가 없는 줄은 점수 링을 그릴 수 없어 뺀다.
 * 이름 아래 줄은 그림(「100g당 당류 4.3g」)이 어느 성분을 보일지 정하지 않아(UI 남은 질문 42), 그때까지 카드 태그 첫 글을 쓴다
 */
export function toSimilar(items: RankedProduct[]): SimilarProduct[] {
  return items.flatMap((item) =>
    item.score
      ? [
          {
            id: item.id,
            brand: item.brand,
            name: item.name,
            image: item.imageUrl,
            score: { value: toScore(item.score.value), band: item.score.band },
            meta: item.tags[0]?.label ?? null,
          },
        ]
      : [],
  );
}
