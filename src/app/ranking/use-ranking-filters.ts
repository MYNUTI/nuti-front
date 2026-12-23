"use client";

import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { useRef, useState } from "react";

import { logEvent, logFilter } from "@/lib/logging/track";
import { rankingQueries } from "@/lib/ranking/queries";

import { type FilterTab, parseRankingFilters, pruneFilters } from "./format";
import { NO_FILTERS, type RankingFilters } from "./model";

const FILTER_LOG_TYPE = {
  sellers: "seller",
  brands: "brand",
  nutrients: "nutrient",
  ingredients: "ingredient",
} as const;

/** 새로 건 값마다 필터 로그 한 건(뺀 값 · 그대로 둔 값은 보내지 않는다) */
export function addedFilters(before: RankingFilters, after: RankingFilters) {
  return (Object.keys(FILTER_LOG_TYPE) as (keyof RankingFilters)[]).flatMap(
    (tab) =>
      (after[tab] as string[])
        .filter((value) => !(before[tab] as string[]).includes(value))
        .map((value) => ({
          filterType: FILTER_LOG_TYPE[tab],
          filterValue: value,
        })),
  );
}

/**
 * 2-2 순위 화면(중분류 하나 · 대분류 전체)의 필터 상태: 걸린 필터, 열린 시트의 탭, 초기화 뒤 포커스를 받을 판매처 칩.
 * 걸린 필터는 라우터의 지금 주소에서 읽는다(뒤로 와서 다시 붙을 때 서버 값은 라우터 캐시의 것이고,
 * window.location은 화면을 옮기는 중엔 아직 이전 주소다). 주소에 다시 쓰는 일은 화면이 맡는다(다른 값과 함께 쓰므로)
 */
export function useRankingFilters(
  onApply?: () => void,
  /**
   * 지금 종류(칩 · 대분류 코드). 주면 들어올 때 걸려 있던 칩 중 이 종류에 없는 것을 한 번 푼다(SRCH_007 12-11 — 다른
   * 종류에서 필터를 건 채 옮겨 온 경우). 첫 화면(종류 없음)은 주지 않는다
   */
  category?: string,
) {
  const searchParams = useSearchParams();
  const [filters, setFilters] = useState<RankingFilters>(() =>
    parseRankingFilters(
      searchParams.getAll("seller"),
      searchParams.getAll("brand"),
      searchParams.getAll("nutrient"),
      searchParams.getAll("ingredient"),
    ),
  );
  const [tab, setTab] = useState<FilterTab | null>(null);
  const sellerChip = useRef<HTMLButtonElement>(null);

  // 들어올 때 걸린 칩을 정리했거나(또는 사용자가 먼저 바꿔) 더 정리하지 않는다
  const [pruned, setPruned] = useState(false);

  const change = (next: RankingFilters) => {
    addedFilters(filters, next).forEach(logFilter);
    setFilters(next);
    // 사용자가 먼저 필터를 바꿨으면 늦게 온 정리 결과로 들어올 때의 필터를 되살리지 않는다
    setPruned(true);
    onApply?.();
  };

  /** 시트의 「n개 제품 보기」. 이벤트 `filter`에 고른 조건 전체를 싣는다(LOG_002) */
  const apply = (next: RankingFilters) => {
    logEvent("filter", { screen: "2-5", props: next });
    change(next);
  };

  // 들어올 때 걸린 칩만 본다(그 뒤 시트에서 고른 칩은 이 종류의 목록에서 고른 것이라 풀 일이 없다)
  const [entry] = useState(filters);
  const prunable =
    category !== undefined &&
    (entry.nutrients.length > 0 ||
      entry.brands.length > 0 ||
      entry.ingredients.length > 0);
  // 정리 말고도 2-2 「원재료」 칩을 보일지(그 범위에 뜨는 원재료 칩이 있는지) 알아야 해서 늘 부른다.
  // 원재료 칸은 종류로만 정해지고 고른 필터와 상관없다(백엔드 `RankingService.ingredientChips`)
  const sheet = useQuery(rankingQueries.filters(category ?? null));
  const brandList = useQuery({
    ...rankingQueries.brands(category ?? null),
    enabled: prunable && entry.brands.length > 0,
  });
  const [brandReleased, setBrandReleased] = useState(false);
  // 못 받은 쪽은(실패) 그 탭을 그대로 두고 나머지로 정리한다(`pruneFilters`의 null)
  const sheetReady =
    (entry.nutrients.length === 0 && entry.ingredients.length === 0) ||
    !!sheet.data ||
    sheet.isError;
  const brandsReady =
    entry.brands.length === 0 || !!brandList.data || brandList.isError;
  // 받은 값으로 한 번만 고친다. 받은 값에서 정해지는 상태라 effect 대신 그리는 중에 고친다(React 「이전 값으로 상태 고치기」)
  if (prunable && !pruned && sheetReady && brandsReady) {
    setPruned(true);
    const result = pruneFilters(entry, {
      hiddenNutrients: sheet.data
        ? sheet.data.nutrients.filter((n) => n.hidden).map((n) => n.code)
        : null,
      brandNames: brandList.data
        ? brandList.data.items.map((b) => b.name)
        : null,
      // 배포 전 서버(필드 없음)는 모르는 것으로 보고 그대로 둔다
      ingredientCodes: sheet.data?.ingredients
        ? sheet.data.ingredients.flatMap((s) =>
            s.rows.flatMap((r) => r.chips.map((c) => c.code)),
          )
        : null,
    });
    if (result) {
      // 알림 없이 푸는 것이라 필터 로그를 남기지 않는다(새로 건 값이 없다)
      setFilters(result.next);
      setBrandReleased(result.brandReleased);
      onApply?.();
    }
  }

  return {
    filters,
    apply,
    /** 누른 「초기화」가 사라지므로 포커스를 첫 칩(판매처)으로 옮긴다 */
    reset: () => {
      change(NO_FILTERS);
      sellerChip.current?.focus();
    },
    /** 열린 필터 시트의 탭. 닫혀 있으면 null */
    tab,
    open: setTab,
    close: () => setTab(null),
    sellerChip,
    /** 들어올 때 이 종류에 없는 브랜드를 풀었으면 true(「이 종류에 없는 브랜드라 풀었어요」) */
    brandReleased,
    /**
     * 2-2 「원재료」 칩을 보일지 — 그 범위에 뜨는 원재료 칩이 하나라도 있을 때(9306:17692). 아직 모르면(불러오는 중 ·
     * 실패 · 배포 전 서버) 숨긴다. 걸린 원재료가 있으면 풀 수 있게 늘 보인다
     */
    ingredientTab:
      filters.ingredients.length > 0 ||
      (sheet.data?.ingredients?.length ?? 0) > 0,
  };
}
