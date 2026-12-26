import {
  infiniteQueryOptions,
  mutationOptions,
  useInfiniteQuery,
  useMutation,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import type { Goal } from "@/lib/goal/types";
import { setHistoryItemSaved } from "@/lib/history/queries";
import { meKeys } from "@/lib/me/keys";
import { productKeys } from "@/lib/product/keys";
import type { ProductResult } from "@/lib/product/types";
import {
  deleteSavedProduct,
  fetchSavedProducts,
  postSavedProduct,
} from "@/lib/saved/api";
import { savedKeys } from "@/lib/saved/keys";
import { setSearchItemSaved } from "@/lib/search/queries";

// 서버 기본값과 같다
const SAVED_PAGE_SIZE = 20;

export const savedQueries = {
  /** 4-4 즐겨찾기. `goal`은 화면의 내 목표(`useDeviceGoal`, 없으면 WEIGHT_LOSS)를 넘긴다 */
  list: (goal: Goal) =>
    infiniteQueryOptions({
      queryKey: savedKeys.list(goal),
      queryFn: ({ pageParam, signal }) =>
        fetchSavedProducts(
          api,
          { goal, page: pageParam, size: SAVED_PAGE_SIZE },
          signal,
        ),
      initialPageParam: 1,
      getNextPageParam: (lastPage, _pages, lastPageParam) =>
        lastPage.hasNext ? lastPageParam + 1 : undefined,
    }),
};

export function useSavedProducts(goal: Goal) {
  return useInfiniteQuery(savedQueries.list(goal));
}

// 성공 후 다시 불러올 조회는 API 작업 플랜 「기능 → 엔드포인트 매핑」을 따른다(09단계 확정).
// 마이는 저장 수(`recordCount`)를 보여 준다

// 상품 상세는 다시 조회하면 조회수가 올라 캐시의 `saved`만 바꾼다(플랜 03단계 결정)
function setDetailSaved(
  queryClient: QueryClient,
  productId: string,
  saved: boolean,
) {
  queryClient.setQueryData<ProductResult>(
    productKeys.detail(productId),
    (detail) => detail && { ...detail, saved },
  );
}

/**
 * `screenNotice`: 실패 문장을 화면이 직접 띄운다(3-2 · 4-4의 「저장하지 못했어요. 다시 눌러 주세요.」, 기능명세
 * 「저장(♡), 즐겨찾기」). 그때는 공통 알림 띠를 끈다(3-2 · 4-1 · 4-4). 아니면 공통 알림 띠가 알린다
 */
type SavedMutationOptions = { screenNotice?: boolean };
/** `restore`: 「저장을 풀었어요」의 되돌리기에서만 켠다(목록의 원래 자리로) */
type SaveOptions = SavedMutationOptions & { restore?: boolean };

export const savedMutations = {
  save: (
    queryClient: QueryClient,
    { screenNotice, restore }: SaveOptions = {},
  ) =>
    mutationOptions({
      mutationFn: (productId: string) =>
        postSavedProduct(api, productId, { restore }),
      meta: { notifyError: !screenNotice },
      onSuccess: (_result, productId) => {
        setDetailSaved(queryClient, productId, true);
        setSearchItemSaved(queryClient, productId, true);
        setHistoryItemSaved(queryClient, productId, true);
        return Promise.all([
          queryClient.invalidateQueries({ queryKey: savedKeys.all }),
          queryClient.invalidateQueries({ queryKey: meKeys.summary() }),
        ]);
      },
    }),
  remove: (
    queryClient: QueryClient,
    { screenNotice }: SavedMutationOptions = {},
  ) =>
    mutationOptions({
      mutationFn: (productId: string) => deleteSavedProduct(api, productId),
      meta: { notifyError: !screenNotice },
      onSuccess: (_result, productId) => {
        setDetailSaved(queryClient, productId, false);
        setSearchItemSaved(queryClient, productId, false);
        setHistoryItemSaved(queryClient, productId, false);
        return Promise.all([
          queryClient.invalidateQueries({ queryKey: savedKeys.all }),
          queryClient.invalidateQueries({ queryKey: meKeys.summary() }),
        ]);
      },
    }),
};

export function useSaveProduct(options?: SaveOptions) {
  return useMutation(savedMutations.save(useQueryClient(), options));
}

export function useRemoveSavedProduct(options?: SavedMutationOptions) {
  return useMutation(savedMutations.remove(useQueryClient(), options));
}
