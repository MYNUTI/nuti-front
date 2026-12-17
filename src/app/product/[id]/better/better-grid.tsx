"use client";

import { ProductCard } from "@/components/common/product-card";
import type { Goal } from "@/lib/goal/types";

import { MorePages, useBetterPages } from "./better-pages";

/** 3-4 더 맞는 제품(전체)의 3열 사진 카드(순위 숫자 없음, 점수 높은 순) */
export function BetterGrid({
  productId,
  goal,
}: {
  productId: string;
  goal: Goal;
}) {
  const { items, query } = useBetterPages(productId, goal);
  return (
    <>
      <ul className="grid grid-cols-3 gap-x-2.5 gap-y-5 px-5 pt-1">
        {items.map((p) => (
          <li key={p.id}>
            <ProductCard product={p} fluid />
          </li>
        ))}
      </ul>
      <MorePages query={query} />
    </>
  );
}
