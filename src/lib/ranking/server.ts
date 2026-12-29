import "server-only";
import { cache } from "react";
import { ApiError } from "@/lib/api/errors";
import { serverApi } from "@/lib/api/server";
import { fetchRanking, fetchRankingCategories } from "@/lib/ranking/api";
import type { RankedProduct, RankingGoal } from "@/lib/ranking/types";

/**
 * 2-2 서버 렌더용 분류(대분류 15개 + 순위가 열린 칩). 닫힌 칩 · 없는 칩 주소의 이동과 404, 제목, 대분류 · 칩 이름에 쓴다.
 * 같은 렌더의 `generateMetadata`와 페이지가 한 번만 부르게 React `cache()`로 감싼다
 */
export const getRankingCategories = cache(() =>
  fetchRankingCategories(serverApi),
);

/**
 * 3-6 「같은 종류에서 점수가 있는 제품」: 그 분류 순위의 위 `size`개(점수 높은 순). 순위가 열리지 않은
 * 분류(404 `RANKING_NOT_OPEN`)와 칩이 아닌 분류(404 `RESOURCE_NOT_FOUND`)는 보일 제품이 없어 빈 목록이다
 */
export async function getRankingTop(
  category: string,
  goal: RankingGoal,
  size: number,
): Promise<RankedProduct[]> {
  try {
    const page = await fetchRanking(serverApi, {
      category,
      goal,
      page: 0,
      size,
    });
    return page.items;
  } catch (error) {
    if (
      error instanceof ApiError &&
      (error.code === "RANKING_NOT_OPEN" || error.code === "RESOURCE_NOT_FOUND")
    )
      return [];
    throw error;
  }
}
