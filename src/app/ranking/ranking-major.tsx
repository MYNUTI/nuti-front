"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import Link from "next/link";

import { Button } from "@/components/common/button";
import { EmptyState, ErrorState } from "@/components/common/empty-state";
import { TabBar } from "@/components/common/tab-bar";
import { Toast } from "@/components/common/toast";
import { LoadingText } from "@/components/common/loading-line";
import { useDeviceGoal } from "@/lib/goal/device";
import { rankingQueries } from "@/lib/ranking/queries";

import type { RankingGoal, RankingMajor, RankingSort } from "./model";
import {
  filterSummary,
  RANKING_GOAL_LABEL,
  rankingHref,
  writeFilterParams,
  noResultTitle,
} from "./format";
import { RankingCategorySheet } from "./ranking-category-sheet";
import { RankingFilterSheet } from "./ranking-filter-sheet";
import {
  CriteriaRow,
  FilterChips,
  GroupCard,
  MidTabs,
  RankingTitleBar,
} from "./ranking-frame";
import { RankRow } from "./ranking-items";
import { useRankingFilters } from "./use-ranking-filters";
import { useRankingView } from "./use-ranking-view";

// 【최종】 메모: 묶음마다 실제 제품 상위 3개(다이어트 점수 순). 서버(`GET /rankings/overview`)도 칩마다 3개를 준다
const ROWS_PER_GROUP = 3;

/*
 * 2-2 점수 순위(대분류 전체, 【최종】 ⑥ 9306:17910 · 간편식 예시 18827) — 대분류 하나의 전체 보기.
 * 홈의 대분류 타일, 중분류 탭 「전체」, 2-5f 식품 분류의 「전체」 칩에서 온다.
 * 틀(제목 줄 · 중분류 탭 · 필터 칩)은 중분류 하나와 같고 정렬 버튼은 없다. 중분류끼리는 비교하지 않으므로
 * 묶음마다 1위에서 3위를 따로 매긴다.
 * 필터 적용(【최종】 18735): 묶음마다 필터에 맞는 상위 3개, 맞는 제품이 없는 묶음은 뺀다. 기준 줄 앞에 「쿠팡 제품만,」.
 * 묶음의 「전체 보기」 · 중분류 탭은 같은 필터를 건 채 그 중분류 순위로 간다.
 */
export function RankingMajorAll({
  majors,
  major,
  goal: serverGoal,
  sort,
  failed,
}: {
  /** 분류 목록(종류 고르기 시트) */
  majors: readonly RankingMajor[];
  major: RankingMajor;
  goal: RankingGoal;
  /** 이 화면에는 정렬이 없지만 중분류 탭으로 옮길 때 고른 정렬을 잇는다 */
  sort: RankingSort;
  /** 미리 보기 `?state=error` */
  failed: boolean;
}) {
  const router = useRouter();
  // 서버가 쿠키로 읽은 목표. 브라우저에서는 기기 목표를 따른다(뒤로 가기는 이전 서버 그림을 다시 쓰고, 쿠키가 막히면 서버가 모른다)
  const goal = useDeviceGoal() ?? serverGoal;
  const filter = useRankingFilters(undefined, major.code);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const closeCategory = () => setCategoryOpen(false);
  const { filters } = filter;

  // 걸린 필터를 주소에 남겨 새로 고치거나 상세에서 뒤로 와도 같은 묶음이 열린다(정렬 등 다른 값은 그대로)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    writeFilterParams(params, filters);
    const query = params.toString();
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${query ? `?${query}` : ""}`,
    );
  }, [filters]);

  const overview = useQuery({
    ...rankingQueries.overview({ major: major.code, goal, filters }),
    // 필터를 바꾸면 새 묶음이 올 때까지 앞 묶음을 둔다
    placeholderData: keepPreviousData,
  });
  useRankingView(major.code, !failed && !!overview.data);
  const groups = (overview.data?.groups ?? []).map((group) => ({
    chip: group.category,
    coverage: group.coverage,
    items: group.items.slice(0, ROWS_PER_GROUP),
  }));
  const summary = filterSummary(filters);
  const hrefFor = (code: string) => rankingHref(code, { sort, filters });

  return (
    <>
      <main className="flex flex-1 flex-col bg-bg-page pb-[calc(57px+var(--safe-bottom))]">
        <header className="sticky top-0 z-10 bg-bg-page pt-safe">
          <RankingTitleBar
            major={major.name}
            onMajorClick={() => setCategoryOpen(true)}
          />
          <MidTabs
            majorCode={major.code}
            chips={major.chips}
            activeCode={major.code}
            hrefFor={hrefFor}
          />
        </header>
        <FilterChips
          filters={filters}
          onFilterClick={filter.open}
          onReset={filter.reset}
          sellerChipRef={filter.sellerChip}
          ingredientTab={filter.ingredientTab}
        />
        <CriteriaRow
          lines={[
            `${summary ? `${summary}, ` : ""}${RANKING_GOAL_LABEL[goal]} 목표로 종류마다 상위 ${ROWS_PER_GROUP}개`,
            // 개수 · 날짜 줄은 두지 않는다(SRCH_007 12-11)
            null,
          ]}
        />

        <div className="flex flex-1 flex-col gap-2.5 bg-bg-band px-4 py-4">
          {failed || (overview.isError && !overview.data) ? (
            <ErrorState
              title="순위를 불러오지 못했어요"
              onRetry={() =>
                failed ? router.refresh() : void overview.refetch()
              }
              retryKind="secondary"
              className="rounded-md bg-white"
            />
          ) : !overview.data ? (
            // 그린 화면이 없어 「더 불러오는 중」과 같은 모양의 한 줄로 둔다(2-4와 같다)
            <p
              role="status"
              className="py-3 text-center text-[13px] leading-4 text-text-sub"
            >
              <LoadingText />
            </p>
          ) : groups.length === 0 && summary && major.chips.length > 0 ? (
            <EmptyState
              // 필터에 맞는 묶음이 하나도 없을 때. 중분류 순위의 필터 0건과 같은 문장 · 버튼(SRCH_007 · K14)
              title={noResultTitle(filters, major.name)}
              description="필터를 풀거나 이름으로 찾아보세요."
              className="rounded-md bg-white"
              actions={
                <>
                  <Button size="M" onClick={filter.reset}>
                    필터 초기화
                  </Button>
                  <Button kind="tertiary" size="M" asChild>
                    <Link href="/search">이름으로 찾기</Link>
                  </Button>
                </>
              }
            />
          ) : groups.length === 0 ? (
            <EmptyState
              // 순위가 열린 중분류가 없는 대분류(2-5f는 「전체」를 보이지 않지만 홈 대분류 타일은 메모대로 여기로 온다). 그림이 없어 임시 문장
              title="이 종류는 아직 순위가 열리지 않았어요"
              description="점수 있는 제품이 충분히 모이면 순위가 열려요."
              className="rounded-md bg-white"
            />
          ) : (
            groups.map(({ chip, items }) => (
              <GroupCard
                key={chip.code}
                id={`chip-${chip.code}`}
                title={chip.name}
                moreHref={hrefFor(chip.code)}
              >
                <ul className="flex flex-col gap-1.5">
                  {items.map((product) => (
                    <li key={product.id}>
                      <RankRow product={product} />
                    </li>
                  ))}
                </ul>
              </GroupCard>
            ))
          )}
        </div>
      </main>
      <TabBar />
      {categoryOpen && (
        // 열 때마다 새로 붙여 지금 보는 대분류가 펼친 채 열리게 한다
        <RankingCategorySheet
          open
          onOpenChange={(open) => !open && closeCategory()}
          majors={majors}
          activeCode={major.code}
          hrefFor={hrefFor}
        />
      )}
      {filter.brandReleased && (
        // 다른 종류에서 건 브랜드가 이 종류에 없어 풀었을 때(SRCH_007 12-11). 하단 탭 위 기본 자리
        <Toast message="이 종류에 없는 브랜드라 풀었어요" brief />
      )}
      {filter.tab && (
        <RankingFilterSheet
          open
          onOpenChange={(open) => !open && filter.close()}
          tab={filter.tab}
          category={major.code}
          categoryName={major.name}
          applied={filters}
          onApply={filter.apply}
          ingredientTab={filter.ingredientTab}
        />
      )}
    </>
  );
}
