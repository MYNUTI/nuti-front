import {
  MutationObserver,
  QueryClient,
  type MutationObserverOptions,
} from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "@/lib/api/client";
import { historyKeys } from "@/lib/history/keys";
import type { HistoryPage } from "@/lib/history/types";
import { meKeys } from "@/lib/me/keys";
import { productKeys } from "@/lib/product/keys";
import { savedKeys } from "@/lib/saved/keys";
import { savedMutations, savedQueries } from "@/lib/saved/queries";
import { searchKeys } from "@/lib/search/keys";
import type { SearchResult } from "@/lib/search/types";
import { toProductCard } from "@/lib/product/mapper";
import { stubDocumentCookie, stubWebLocks } from "@/test/browser";
import { productCardDto } from "@/test/product";
import { mockAdapter, success } from "@/test/http";

const originalAdapter = api.defaults.adapter;

function run<TData, TVariables>(
  options: MutationObserverOptions<TData, Error, TVariables>,
  queryClient: QueryClient,
  variables: TVariables,
) {
  return new MutationObserver(queryClient, options).mutate(variables);
}

describe("savedQueries.list", () => {
  it("1쪽부터 hasNext면 다음 페이지 번호를, 아니면 undefined를 준다", () => {
    const { getNextPageParam, initialPageParam } =
      savedQueries.list("WEIGHT_LOSS");
    expect(initialPageParam).toBe(1);
    const page = (hasNext: boolean) => ({ items: [], totalCount: 0, hasNext });
    expect(getNextPageParam(page(true), [], 1, [1])).toBe(2);
    expect(getNextPageParam(page(false), [], 3, [1, 2, 3])).toBeUndefined();
  });
});

describe("savedMutations", () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    stubDocumentCookie();
    stubWebLocks();
    queryClient = new QueryClient();
  });
  afterEach(() => {
    api.defaults.adapter = originalAdapter;
    vi.unstubAllGlobals();
  });

  it.each([
    ["save", true, { saved: true, savedCount: 1 }],
    ["remove", false, { saved: false }],
  ] as const)(
    "%s는 상세·검색·기록 캐시의 saved만 바꾸고 다시 부르지 않는다",
    async (name, saved, response) => {
      api.defaults.adapter = mockAdapter(() => success(response)).adapter;
      queryClient.setQueryData(productKeys.detail("7"), {
        status: "INSUFFICIENT",
        saved: !saved,
      });
      queryClient.setQueryData(savedKeys.list("WEIGHT_LOSS"), {
        pages: [],
        pageParams: [],
      });
      queryClient.setQueryData(meKeys.summary(), {});
      const searchPage: SearchResult = {
        query: "두유",
        goal: "WEIGHT_LOSS",
        sort: "SCORE",
        sortLabel: "점수 높은 순",
        total: 1,
        hasNext: false,
        sortVersion: 1,
        snapshotId: null,
        pinned: null,
        category: null,
        items: [toProductCard(productCardDto({ saved: !saved }))],
        didYouMean: null,
        sameCategoryTop: [],
        canRequestAnalysis: false,
      };
      queryClient.setQueryData(searchKeys.result("두유", "WEIGHT_LOSS"), {
        pages: [searchPage],
        pageParams: [0],
      });

      const historyPage: HistoryPage = {
        total: 1,
        hasNext: false,
        items: [
          {
            product: toProductCard(productCardDto({ saved: !saved })),
            viewedAt: "2026-12-03T00:30:00+09:00",
          },
        ],
      };
      queryClient.setQueryData(historyKeys.list("WEIGHT_LOSS", []), {
        pages: [historyPage],
        pageParams: [0],
      });

      await run(savedMutations[name](queryClient), queryClient, "7");

      expect(queryClient.getQueryData(productKeys.detail("7"))).toEqual({
        status: "INSUFFICIENT",
        saved,
      });
      expect(
        queryClient.getQueryState(productKeys.detail("7"))?.isInvalidated,
      ).toBe(false);
      expect(
        queryClient.getQueryState(savedKeys.list("WEIGHT_LOSS"))?.isInvalidated,
      ).toBe(true);
      expect(queryClient.getQueryState(meKeys.summary())?.isInvalidated).toBe(
        true,
      );
      const search = queryClient.getQueryData<{ pages: SearchResult[] }>(
        searchKeys.result("두유", "WEIGHT_LOSS"),
      )!;
      expect(search.pages[0].items[0].saved).toBe(saved);
      expect(
        queryClient.getQueryState(searchKeys.result("두유", "WEIGHT_LOSS"))
          ?.isInvalidated,
      ).toBe(false);
      const history = queryClient.getQueryData<{ pages: HistoryPage[] }>(
        historyKeys.list("WEIGHT_LOSS", []),
      )!;
      expect(history.pages[0].items[0].product.saved).toBe(saved);
      expect(
        queryClient.getQueryState(historyKeys.list("WEIGHT_LOSS", []))
          ?.isInvalidated,
      ).toBe(false);
    },
  );

  it("restore를 켠 저장만 되돌리기로 보낸다", async () => {
    const mock = mockAdapter(() => success({ saved: true, savedCount: 1 }));
    api.defaults.adapter = mock.adapter;
    await run(
      savedMutations.save(queryClient, { restore: true }),
      queryClient,
      "7",
    );
    await run(savedMutations.save(queryClient), queryClient, "7");
    expect(mock.requests.map(({ params }) => params)).toEqual([
      { restore: true },
      undefined,
    ]);
  });

  it("상세 캐시가 없으면 만들지 않는다", async () => {
    api.defaults.adapter = mockAdapter(() =>
      success({ saved: true, savedCount: 1 }),
    ).adapter;
    await run(savedMutations.save(queryClient), queryClient, "7");
    expect(queryClient.getQueryData(productKeys.detail("7"))).toBeUndefined();
  });
});

describe("savedMutations 실패 알림", () => {
  it.each(["save", "remove"] as const)(
    "%s는 화면이 알릴 때만 공통 알림 띠를 끈다",
    (name) => {
      const queryClient = new QueryClient();
      expect(savedMutations[name](queryClient).meta?.notifyError).toBe(true);
      expect(
        savedMutations[name](queryClient, { screenNotice: true }).meta
          ?.notifyError,
      ).toBe(false);
    },
  );
});
