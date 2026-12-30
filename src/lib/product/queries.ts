import {
  infiniteQueryOptions,
  queryOptions,
  skipToken,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import type { Goal } from "@/lib/goal/types";
import {
  fetchAlternatives,
  fetchCompare,
  fetchProductDetail,
  postBarcodePick,
} from "@/lib/product/api";
import { productKeys } from "@/lib/product/keys";
import { lookupBarcode } from "@/lib/scan/lookup";
import type { Gtin } from "@/lib/scan/types";

// 서버 기본값과 같다
const ALTERNATIVES_PAGE_SIZE = 20;

/** 서버가 받는 비교 개수 */
export const COMPARE_MIN = 2;

/** 비교할 제품 ID를 겹치지 않게 순서대로 맞춘다(같은 조합이면 같은 캐시 · 같은 요청) */
export function compareIds(ids: readonly string[]): string[] {
  return [...new Set(ids)].sort();
}

export const productQueries = {
  barcode: (gtin: Gtin | null) =>
    queryOptions({
      queryKey: productKeys.barcode(gtin),
      queryFn: gtin ? ({ signal }) => lookupBarcode(gtin, signal) : skipToken,
      // 서버는 미등록·영양정보 부족 바코드를 조회할 때마다 분석 대기의 요청 수를 올린다. 캐시가 남아 있는
      // 동안(기본 gcTime 5분) 스캔 화면에 다시 들어와도 같은 바코드를 또 부르지 않게 한다. 목표가 바뀌면
      // 무효화로 다시 부른다
      staleTime: Infinity,
    }),
  detail: (productId: string) =>
    queryOptions({
      queryKey: productKeys.detail(productId),
      queryFn: ({ signal }) => fetchProductDetail(api, productId, { signal }),
      // 상세는 서버 컴포넌트가 조회해 HydrationBoundary로 넣는다. 서버가 조회마다 조회수를 올려
      // 클라이언트가 다시 조회하지 않게 한다. 값이 바뀌는 경우(저장·해제는 setQueryData, 목표 변경은
      // 무효화)는 변경 쪽에서 직접 고친다
      staleTime: Infinity,
    }),
  /** 3-4 더 맞는 제품. 점수는 `goal` 기준이라 목표마다 따로 캐시한다 */
  alternatives: (productId: string, goal: Goal) =>
    infiniteQueryOptions({
      queryKey: productKeys.alternatives(productId, goal),
      queryFn: ({ pageParam, signal }) =>
        fetchAlternatives(
          api,
          productId,
          { goal, page: pageParam, size: ALTERNATIVES_PAGE_SIZE },
          signal,
        ),
      initialPageParam: 0,
      getNextPageParam: (lastPage, _pages, lastPageParam) =>
        lastPage.hasNext ? lastPageParam + 1 : undefined,
    }),
  /** 3-5 제품 비교. 서버가 2개 이상만 받아, 그보다 적으면 부르지 않는다 */
  compare: (ids: readonly string[], goal: Goal) => {
    const sorted = compareIds(ids);
    return queryOptions({
      queryKey: productKeys.compare(sorted, goal),
      queryFn:
        sorted.length >= COMPARE_MIN
          ? ({ signal }) => fetchCompare(api, { ids: sorted, goal }, signal)
          : skipToken,
    });
  },
};

export function useProductByBarcode(gtin: Gtin | null) {
  return useQuery(productQueries.barcode(gtin));
}

export function useProductDetail(productId: string) {
  return useQuery(productQueries.detail(productId));
}

export function useAlternatives(productId: string, goal: Goal) {
  return useInfiniteQuery(productQueries.alternatives(productId, goal));
}

/**
 * 바코드에 제품을 고른다(`postBarcodePick`). 결과를 기다려 알림을 띄울지 정하는 쪽이 실패를 다루고, 실패해도 결과 화면으로는
 * 가므로 공통 알림 띠는 끈다
 */
export function usePickBarcodeProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      barcode: string;
      productId: string;
      kind: "CONFIRM" | "MULTIPLE";
    }) =>
      postBarcodePick(api, input.barcode, {
        productId: input.productId,
        kind: input.kind,
      }),
    meta: { notifyError: false },
    // 「아니에요」나 3-6 시트의 「이름으로 찾기」 뒤 3-2에서 고르면 3-1은 이미 떠나 있다. 서버가 다음 조회부터 바로 결과를 주도록 남은 조회 캐시를 버린다
    // (3-1이 떠 있는 동안은 그 화면이 떠날 때 버린다 — 지금 버리면 다시 조회해 이동이 겹친다)
    onSuccess: (_data, input) =>
      queryClient.removeQueries({
        queryKey: productKeys.barcode(input.barcode),
        type: "inactive",
      }),
  });
}
