import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { NO_FILTERS } from "./model";
import { addedFilters, useRankingFilters } from "./use-ranking-filters";

const mocks = vi.hoisted(() => ({
  search: "",
  sheet: undefined as unknown,
  logEvent: vi.fn(),
  logFilter: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(mocks.search),
}));
vi.mock("@tanstack/react-query", async (original) => ({
  ...(await original<typeof import("@tanstack/react-query")>()),
  // 브랜드 목록은 걸린 브랜드가 있을 때만 켠다(`enabled`). 여기서는 늘 꺼져 있다
  useQuery: ({ enabled = true }: { enabled?: boolean }) => ({
    data: enabled ? mocks.sheet : undefined,
    isError: false,
  }),
}));
vi.mock("@/lib/logging/track", () => ({
  logEvent: mocks.logEvent,
  logFilter: mocks.logFilter,
}));

/** 훅을 서버 렌더로 한 번 그려 돌려준 값을 꺼낸다(DOM 테스트 환경이 없다) */
function renderFilters(category?: string) {
  let result!: ReturnType<typeof useRankingFilters>;
  function Probe() {
    result = useRankingFilters(undefined, category);
    return null;
  }
  renderToString(createElement(Probe));
  return result;
}

describe("addedFilters", () => {
  it("새로 건 값만 탭마다 로그 이름으로 돌려준다", () => {
    expect(
      addedFilters(
        { ...NO_FILTERS, sellers: ["CU"] },
        {
          sellers: ["CU", "COUPANG"],
          brands: ["하림"],
          nutrients: ["LOW_SUGAR"],
          ingredients: ["NO_SUGAR"],
        },
      ),
    ).toEqual([
      { filterType: "seller", filterValue: "COUPANG" },
      { filterType: "brand", filterValue: "하림" },
      { filterType: "nutrient", filterValue: "LOW_SUGAR" },
      { filterType: "ingredient", filterValue: "NO_SUGAR" },
    ]);
  });

  it("뺀 값 · 그대로 둔 값은 보내지 않는다", () => {
    expect(
      addedFilters(
        { ...NO_FILTERS, sellers: ["CU", "COUPANG"] },
        { ...NO_FILTERS, sellers: ["CU"] },
      ),
    ).toEqual([]);
  });
});

describe("이벤트 filter", () => {
  beforeEach(() => {
    mocks.search = "";
    mocks.sheet = undefined;
    mocks.logEvent.mockClear();
    mocks.logFilter.mockClear();
  });

  it("시트에서 적용하면 고른 조건 전체를 보낸다", () => {
    mocks.search = "seller=CU";
    const next = { ...NO_FILTERS, sellers: ["CU" as const], brands: ["하림"] };
    renderFilters().apply(next);
    expect(mocks.logEvent.mock.calls).toEqual([
      ["filter", { screen: "2-5", props: next }],
    ]);
  });

  it("초기화는 보내지 않는다", () => {
    mocks.search = "seller=CU";
    renderFilters().reset();
    expect(mocks.logEvent).not.toHaveBeenCalled();
  });

  it("들어올 때 이 종류에 없는 칩을 저절로 풀어도 보내지 않는다", () => {
    mocks.search = "nutrient=LOW_SUGAR";
    mocks.sheet = {
      nutrients: [{ code: "LOW_SUGAR", hidden: true }],
      ingredients: [],
    };
    expect(renderFilters("01").filters.nutrients).toEqual([]);
    expect(mocks.logEvent).not.toHaveBeenCalled();
    expect(mocks.logFilter).not.toHaveBeenCalled();
  });
});
