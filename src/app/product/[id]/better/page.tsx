import type { Metadata } from "next";
import { HydrationBoundary } from "@tanstack/react-query";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { BackButton } from "@/components/common/back-button";
import { SectionHeader } from "@/components/common/section-header";
import { TopBar, TopBarButton } from "@/components/common/top-bar";
import { IconSearch } from "@/components/icons";
import { readServerDeviceGoal } from "@/lib/goal/device.server";
import { getAlternativesFirstPage } from "@/lib/product/server";

import { SCREEN_GOAL, toBetterItems, toScore } from "../to-screen";
import { BetterGrid } from "./better-grid";
import { firstPageState } from "./first-page";

export const metadata: Metadata = { title: "더 맞는 제품" };

/*
 * 3-4 더 맞는 제품(전체). 지금 제품보다 점수가 높은 같은 종류 제품을 점수 높은 순 3열 사진 카드로(순위 숫자 없음).
 * 단종 · 생산 중단 제품이 같은 종류 1위면(`nextRank`) 점수가 더 낮을 수 있는 다음 순위 제품이 온다(RSLT_010).
 * 오는 곳: 3-2 「더 맞는 제품 · 전체 ›」, 기록의 「더 맞는 제품 n개 ›」, 3-2(생산 중단).
 * 디자인 메모: 카드 → 그 제품 3-2 · 「제품 골라 비교하기 ›」 → 3-4 더 맞는 제품(동그라미로 골라 비교) · ‹ → 이전.
 * 더 높은 제품이 없으면 이 화면 대신 3-2(더 맞는 제품이 없을 때)의 안내로 보낸다.
 * 데이터는 GET /products/{id}/alternatives(내 목표 기준). 지금 제품의 이름 · 점수도 그 응답의 `current`로 그린다.
 * 첫 페이지는 서버가 그리고, 내리면 끝까지 이어 불러온다(【최종】 메모 「점수가 높은 제품을 모두 볼 때」, `BetterGrid`)
 */
export default async function BetterPage({
  params,
}: PageProps<"/product/[id]/better">) {
  const { id } = await params;
  // 고른 적이 없으면 다이어트 기준이다(ONB_008)
  const goal = (await readServerDeviceGoal()) ?? "WEIGHT_LOSS";
  const page = await getAlternativesFirstPage(id, goal);
  if (!page) notFound();
  const current = page.current.goals?.[goal];
  const better = toBetterItems(page.items, SCREEN_GOAL[goal]);
  if (!current || better.length === 0) redirect(`/product/${id}`);

  return (
    <div className="flex min-h-dvh flex-col bg-bg-page pt-safe">
      <TopBar
        title="더 맞는 제품"
        left={<BackButton fallbackHref={`/product/${id}`} />}
        right={
          <TopBarButton asChild aria-label="검색">
            <Link href="/search">
              <IconSearch />
            </Link>
          </TopBarButton>
        }
      />
      <main className="pb-[calc(20px+var(--safe-bottom))]">
        {/* 단종 1위면 더 높은 제품이 아니라 다음 순위 제품이다(RSLT_010). 이때 문구는 그린 것이 없어 정했다(UI 남은 질문 119) */}
        <SectionHeader
          title={
            page.nextRank
              ? "같은 종류의 다음 순위 제품이에요"
              : "같은 종류에서 점수가 더 높아요"
          }
          description={`${page.current.name}(${toScore(current.score)}점)${page.nextRank ? "이 같은 종류에서 가장 높아요" : "보다 점수가 높아요"}`}
        />
        <div className="px-5 pt-1 pb-2">
          <Link
            href={`/product/${id}/better/pick`}
            className="flex h-11 items-center justify-center rounded-md bg-accent-blue-weak text-body2-bold text-accent-blue-text"
          >
            제품 골라 비교하기 <span aria-hidden>›</span>
          </Link>
        </div>
        <HydrationBoundary state={firstPageState(id, goal, page)}>
          <BetterGrid productId={id} goal={goal} />
        </HydrationBoundary>
      </main>
    </div>
  );
}
