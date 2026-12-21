"use client";

import { useQuery } from "@tanstack/react-query";

import { GoalLink } from "@/app/my/goal/goal-link";
import { SCREEN_GOAL } from "@/app/my/goals";
import { PHOTO_SIZE, toScore } from "@/app/to-card";
import {
  ProductCard,
  type ProductCardItem,
} from "@/components/common/product-card";
import { SectionHeader } from "@/components/common/section-header";
import { LoadingText } from "@/components/common/loading-line";
import { useDeviceGoal } from "@/lib/goal/device";
import type { Goal } from "@/lib/goal/types";
import { rankingQueries } from "@/lib/ranking/queries";
import type { RankingLeaders } from "@/lib/ranking/types";

// 옆으로 넘기는 한 줄이라 앞에서 이만큼만 보인다(사용자 결정)
const MAX_CARDS = 10;

// 「전체 ›」(랭킹 첫 화면, 판매처 쿠팡)과 같은 필터라 같은 캐시를 쓴다
const COUPANG_ONLY = { sellers: ["COUPANG" as const] };

/** 대분류 순서대로 종류마다 1위를 카드로 잇는다. 점수가 없는 제품은 서버가 주지 않지만 타입상 올 수 있어 뺀다 */
export function toCoupangCards(leaders: RankingLeaders): ProductCardItem[] {
  return leaders.groups
    .flatMap((group) => group.items.map((item) => item.product))
    .flatMap((product) =>
      product.score
        ? [
            {
              id: product.id,
              brand: product.brand ?? "",
              name: product.name,
              image: product.imageUrl,
              imageSize: PHOTO_SIZE,
              score: toScore(product.score.value),
              band: product.score.band,
              tags: product.tags,
            },
          ]
        : [],
    )
    .slice(0, MAX_CARDS);
}

/*
 * 2-1 홈 「쿠팡에서 살 수 있는 제품」. 이 목록을 따로 주는 API가 없어, 「전체 ›」가 여는 랭킹 첫 화면(판매처 쿠팡)과
 * 같은 `GET /rankings/leaders?sellers=COUPANG`을 받아 대분류 순서대로 종류마다 1위를 보인다(API 플랜 「남은 질문」).
 * 서버가 지금 쿠팡에서 살 수 있는 제품만 거른다. 점수는 기기 목표 기준이다.
 * 불러오는 중은 한 줄, 못 불러왔거나 카드가 없으면 그린 화면이 없어 이 구역을 숨긴다.
 */
export function PopularSection({ goal: serverGoal }: { goal: Goal }) {
  const goal = useDeviceGoal() ?? serverGoal;
  const leaders = useQuery(
    rankingQueries.leaders({ goal, filters: COUPANG_ONLY }),
  );
  const cards = leaders.data ? toCoupangCards(leaders.data) : [];
  if (leaders.isError || (leaders.data && cards.length === 0)) return null;

  return (
    <section>
      {/* 【최종】 메모(안 정함): 순서와 제목은 인기 자료가 생기면 다시 정한다. 지금은 서버가 주는 임시 순서 */}
      <SectionHeader
        title="쿠팡에서 살 수 있는 제품"
        actionLabel="전체"
        actionHref="/ranking?seller=COUPANG"
        description={
          // 【최종】 메모: 목표 → 5-2 목표 바꾸기
          <GoalLink
            fallback={SCREEN_GOAL[serverGoal]}
            className="text-[12px] leading-5 font-medium text-brand-link"
          />
        }
      />
      {leaders.data ? (
        <div className="flex gap-2.5 overflow-x-auto px-5 pt-1 pb-8">
          {cards.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      ) : (
        // 그린 화면이 없어 2-4와 같은 「불러오는 중」 한 줄
        <p
          role="status"
          className="px-5 pt-1 pb-8 text-center text-[13px] leading-4 text-text-sub"
        >
          <LoadingText />
        </p>
      )}
    </section>
  );
}
