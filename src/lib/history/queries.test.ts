import { QueryClient, type InfiniteData } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";
import { historyKeys } from "@/lib/history/keys";
import { historyQueries, setHistoryItemSaved } from "@/lib/history/queries";
import type { HistoryPage } from "@/lib/history/types";
import { toProductCard } from "@/lib/product/mapper";
import { productCardDto } from "@/test/product";

describe("historyQueries.list", () => {
  it("0쪽부터 hasNext면 다음 페이지 번호를, 아니면 undefined를 준다", () => {
    const { getNextPageParam, initialPageParam } = historyQueries.list(
      "WEIGHT_LOSS",
      [],
    );
    expect(initialPageParam).toBe(0);
    const page = (hasNext: boolean) => ({ items: [], total: 0, hasNext });
    expect(getNextPageParam(page(true), [], 0, [0])).toBe(1);
    expect(getNextPageParam(page(false), [], 2, [0, 1, 2])).toBeUndefined();
  });
});

describe("historyKeys.list", () => {
  it("등급 순서 · 중복이 달라도 같은 키다", () => {
    expect(historyKeys.list("WEIGHT_LOSS", ["C", "A", "C"])).toEqual(
      historyKeys.list("WEIGHT_LOSS", ["A", "C"]),
    );
  });
});

describe("setHistoryItemSaved", () => {
  it("모든 목표 · 등급 캐시에서 그 제품의 ♡만 바꾸고 다시 부르지 않는다", () => {
    const queryClient = new QueryClient();
    const page = (id: number): HistoryPage => ({
      total: 2,
      hasNext: false,
      items: [id, 8].map((productId) => ({
        product: toProductCard(productCardDto({ productId, saved: false })),
        viewedAt: "2026-12-03T00:30:00+09:00",
      })),
    });
    const keys = [
      historyKeys.list("WEIGHT_LOSS", []),
      historyKeys.list("MUSCLE_GAIN", ["A"]),
    ];
    for (const key of keys)
      queryClient.setQueryData(key, { pages: [page(7)], pageParams: [0] });

    setHistoryItemSaved(queryClient, "7", true);

    for (const key of keys) {
      const data =
        queryClient.getQueryData<InfiniteData<HistoryPage, number>>(key)!;
      expect(data.pages[0].items.map((i) => i.product.saved)).toEqual([
        true,
        false,
      ]);
      expect(queryClient.getQueryState(key)?.isInvalidated).toBe(false);
    }
  });
});
