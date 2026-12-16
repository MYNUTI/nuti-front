import {
  infiniteQueryOptions,
  queryOptions,
  useInfiniteQuery,
  useQuery,
} from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { FIRST_LIST_PAGE, nextListPage } from "@/lib/api/list-page";
import {
  fetchRanking,
  fetchRankingBrands,
  fetchRankingCategories,
  fetchRankingFilters,
  fetchRankingLeaders,
  fetchRankingOverview,
} from "@/lib/ranking/api";
import {
  rankingKeys,
  type RankingLeadersKey,
  type RankingListKey,
  type RankingOverviewKey,
} from "@/lib/ranking/keys";
import { mergeRankingPages } from "@/lib/ranking/mapper";
import { RANKING_PAGE_SIZE } from "@/lib/ranking/page-size";
import type { RankingFilters } from "@/lib/ranking/types";

export { RANKING_PAGE_SIZE };

// 분류와 필터 시트의 개수는 제품을 적재할 때만 바뀐다. 화면을 오갈 때마다 다시 받지 않는다
const CATEGORIES_STALE_MS = 5 * 60_000;

export const rankingQueries = {
  categories: () =>
    queryOptions({
      queryKey: rankingKeys.categories(),
      queryFn: ({ signal }) => fetchRankingCategories(api, signal),
      staleTime: CATEGORIES_STALE_MS,
    }),
  /** 칩 하나의 순위(무한 목록). 정렬 · 목표 · 필터가 바뀌면 키가 바뀌어 첫 페이지부터 다시 받는다 */
  list: (key: RankingListKey) =>
    infiniteQueryOptions({
      queryKey: rankingKeys.list(key),
      queryFn: ({ pageParam, signal }) =>
        fetchRanking(
          api,
          { ...key, ...pageParam, size: RANKING_PAGE_SIZE },
          signal,
        ),
      initialPageParam: FIRST_LIST_PAGE,
      // 추천순 · 인기순이 내려 보는 사이 바뀌지 않게 첫 페이지의 판 값을 이어 보낸다
      getNextPageParam: (lastPage, pages) =>
        lastPage.hasNext
          ? nextListPage(pages[0], lastPage.page + 1)
          : undefined,
      select: (data) => mergeRankingPages(data.pages),
    }),
  /** 대분류 전체(열린 칩마다 위 3개) */
  overview: (key: RankingOverviewKey) =>
    queryOptions({
      queryKey: rankingKeys.overview(key),
      queryFn: ({ signal }) => fetchRankingOverview(api, key, signal),
    }),
  /** 첫 화면(종류를 고르지 않았을 때): 대분류마다 중분류 1위 */
  leaders: (key: RankingLeadersKey) =>
    queryOptions({
      queryKey: rankingKeys.leaders(key),
      queryFn: ({ signal }) => fetchRankingLeaders(api, key, signal),
    }),
  /** 필터 시트. `category`는 칩 코드나 대분류 코드, 첫 화면이면 null(전체 제품) */
  filters: (category: string | null, filters?: RankingFilters) =>
    queryOptions({
      queryKey: rankingKeys.filters(category, filters),
      queryFn: ({ signal }) =>
        fetchRankingFilters(api, { category, filters }, signal),
    }),
  /** 입력마다 키가 바뀌므로 디바운스는 화면이 붙인다 */
  brands: (category: string | null, rawQuery = "") => {
    const q = rawQuery.trim();
    return queryOptions({
      queryKey: rankingKeys.brands(category, q),
      queryFn: ({ signal }) => fetchRankingBrands(api, { category, q }, signal),
    });
  },
};

export function useRankingCategories() {
  return useQuery(rankingQueries.categories());
}

export function useRanking(key: RankingListKey) {
  return useInfiniteQuery(rankingQueries.list(key));
}

export function useRankingOverview(key: RankingOverviewKey) {
  return useQuery(rankingQueries.overview(key));
}

export function useRankingLeaders(key: RankingLeadersKey) {
  return useQuery(rankingQueries.leaders(key));
}

export function useRankingFilters(
  category: string | null,
  filters?: RankingFilters,
) {
  return useQuery(rankingQueries.filters(category, filters));
}

export function useRankingBrands(category: string | null, q?: string) {
  return useQuery(rankingQueries.brands(category, q));
}
