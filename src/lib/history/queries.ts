import {
  infiniteQueryOptions,
  useInfiniteQuery,
  type InfiniteData,
  type QueryClient,
} from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import type { Goal } from "@/lib/goal/types";
import { fetchHistory } from "@/lib/history/api";
import { historyKeys } from "@/lib/history/keys";
import type { HistoryGrade, HistoryPage } from "@/lib/history/types";

// 【최종】 4-1 메모 · 기능명세 RTN_001: 12개씩(서버 기본값은 20)
const HISTORY_PAGE_SIZE = 12;

export const historyQueries = {
  /** 4-1 최근 본 제품. `goal`은 화면의 내 목표(`useDeviceGoal`, 없으면 WEIGHT_LOSS) */
  list: (goal: Goal, grades: HistoryGrade[]) =>
    infiniteQueryOptions({
      queryKey: historyKeys.list(goal, grades),
      queryFn: ({ pageParam, signal }) =>
        fetchHistory(
          api,
          { goal, grades, page: pageParam, size: HISTORY_PAGE_SIZE },
          signal,
        ),
      initialPageParam: 0,
      getNextPageParam: (lastPage, _pages, lastPageParam) =>
        lastPage.hasNext ? lastPageParam + 1 : undefined,
    }),
};

export function useHistory(goal: Goal, grades: HistoryGrade[]) {
  return useInfiniteQuery(historyQueries.list(goal, grades));
}

/**
 * 즐겨찾기를 넣고 뺀 뒤 기록 줄의 ♡를 맞춘다. 기록을 다시 부르면 순서가 그대로라 바뀌는 것은 ♡뿐이어서
 * 캐시의 `saved`만 바꾼다(검색 결과 `setSearchItemSaved`와 같다)
 */
export function setHistoryItemSaved(
  queryClient: QueryClient,
  productId: string,
  saved: boolean,
) {
  const markPage = (page: HistoryPage): HistoryPage => ({
    ...page,
    items: page.items.map((item) =>
      item.product.id === productId
        ? { ...item, product: { ...item.product, saved } }
        : item,
    ),
  });
  queryClient.setQueriesData<InfiniteData<HistoryPage, number>>(
    { queryKey: historyKeys.lists() },
    (data) => data && { ...data, pages: data.pages.map(markPage) },
  );
}
