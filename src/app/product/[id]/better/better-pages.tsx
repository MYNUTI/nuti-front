"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";

import { Button } from "@/components/common/button";
import type { Goal } from "@/lib/goal/types";
import { productQueries } from "@/lib/product/queries";

import { joinAlternativePages, SCREEN_GOAL, toBetterItems } from "../to-screen";

/**
 * 3-4 더 맞는 제품(전체 · 골라 비교)의 목록. 【최종】 메모 「점수가 높은 제품을 모두 볼 때」라 첫 페이지 뒤로 끝까지 이어 불러온다.
 * 첫 페이지는 서버(page.tsx)가 받아 HydrationBoundary로 캐시에 넣는다(3-2와 같다). `initialData`로 넣으면 로그아웃 때
 * 캐시를 비워도 그 값으로 되돌아가 이전 계정의 점수가 남는다
 */
export function useBetterPages(productId: string, goal: Goal) {
  const query = useInfiniteQuery({
    ...productQueries.alternatives(productId, goal),
    staleTime: Infinity,
  });
  const items = toBetterItems(
    joinAlternativePages(query.data?.pages ?? []),
    SCREEN_GOAL[goal],
  );
  // 지금 제품의 내 목표 기준 등급(이벤트 `alternative_tap`)
  const currentGrade =
    query.data?.pages[0]?.current.goals?.[goal].grade ?? null;
  return { items, query, currentGrade };
}

/** 목록 끝. 보이면 다음 페이지를 부르고, 받는 동안 「더 불러오는 중」, 실패하면 「더 불러오지 못했어요 · 다시 시도」(2-4와 같다) */
export function MorePages({
  query,
}: {
  query: ReturnType<typeof useBetterPages>["query"];
}) {
  const sentinel = useRef<HTMLDivElement>(null);
  const {
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    fetchNextPage,
  } = query;
  // 실패한 다음 페이지는 「다시 시도」로만 다시 부른다. 그러지 않으면 실패할 때마다 바로 다시 불러 끝없이 반복된다
  const canFetchMore =
    hasNextPage && !isFetchingNextPage && !isFetchNextPageError;

  useEffect(() => {
    const el = sentinel.current;
    if (!el || !canFetchMore) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      void fetchNextPage();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [canFetchMore, fetchNextPage]);

  if (!hasNextPage) return null;
  return (
    <div ref={sentinel} className="flex h-12 items-center justify-center gap-1">
      {/* 영역이 먼저 있어야 읽으므로 늘 두고 글자만 바꾼다 */}
      <p role="status" className="text-body2 text-text-sub">
        {isFetchingNextPage
          ? "더 불러오는 중"
          : isFetchNextPageError
            ? "더 불러오지 못했어요"
            : ""}
      </p>
      {isFetchNextPageError && !isFetchingNextPage && (
        <Button kind="text" size="S" onClick={() => void fetchNextPage()}>
          다시 시도
        </Button>
      )}
    </div>
  );
}
