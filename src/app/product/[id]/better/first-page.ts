import { dehydrate, type DehydratedState } from "@tanstack/react-query";

import type { Goal } from "@/lib/goal/types";
import { getQueryClient } from "@/lib/api/query-client";
import { productKeys } from "@/lib/product/keys";
import type { AlternativesPage } from "@/lib/product/types";

/**
 * 3-4가 서버에서 받은 더 맞는 제품 첫 페이지를 무한 목록 캐시 모양으로 넘긴다(`HydrationBoundary`, 3-2와 같다).
 * 클라이언트(`useBetterPages`)는 같은 키로 다음 페이지부터 이어 받는다
 */
export function firstPageState(
  productId: string,
  goal: Goal,
  firstPage: AlternativesPage,
): DehydratedState {
  const queryClient = getQueryClient();
  queryClient.setQueryData(productKeys.alternatives(productId, goal), {
    pages: [firstPage],
    pageParams: [0],
  });
  return dehydrate(queryClient);
}
