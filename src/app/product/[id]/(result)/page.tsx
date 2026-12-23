import type { Metadata } from "next";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { notFound } from "next/navigation";

import { NoScoreScreen } from "@/app/contribute/product/[id]/no-score-screen";
import { getQueryClient } from "@/lib/api/query-client";
import { readServerDeviceGoal } from "@/lib/goal/device.server";
import { productKeys } from "@/lib/product/keys";
import {
  getAlternativesFirstPage,
  getProductDetail,
} from "@/lib/product/server";
import { BASE_OPEN_GRAPH, publicPage } from "@/lib/seo";

import type { Goal } from "../model";
import { ProductError } from "../product-error";
import { ProductLoading } from "../product-loading";
import { PickMarksCleanup } from "../pick-notice";
import { ProductViewLog } from "../product-view-log";
import { API_GOAL, SCREEN_GOAL, toScore } from "../to-screen";
import { ExcludedResultView } from "./excluded-result";
import { ProductResultView } from "./product-result";

export async function generateMetadata({
  params,
}: PageProps<"/product/[id]">): Promise<Metadata> {
  const { id } = await params;
  const detail = await getProductDetail(id);
  if (!detail) return { title: "제품 정보" };
  // 【최종】 메모 · RSLT_007: 메신저 링크 미리보기는 이름 · 사진 · 다이어트 기준 점수(목표 없이 링크로 들어온 사람이 보는 점수)
  const diet = detail.goals?.WEIGHT_LOSS;
  const description = diet
    ? `다이어트 기준 ${toScore(diet.score)}점 · ${diet.label}`
    : detail.state === "SCORE_EXCLUDED"
      ? "점수를 매기지 않는 카테고리예요"
      : `${detail.name}의 영양성분 정보를 확인해 보세요.`;
  return publicPage(`/product/${encodeURIComponent(id)}`, {
    title: detail.name,
    description,
    openGraph: {
      ...BASE_OPEN_GRAPH,
      title: detail.name,
      description,
      images: detail.imageUrl ? [detail.imageUrl] : BASE_OPEN_GRAPH.images,
    },
  });
}

/*
 * 3-2 제품 결과. 위에서부터 제품 머리 · 점수 · 이 점수인 이유 · 영양성분 · 더 맞는 제품 · 쿠팡 고지, 아래 고정 줄.
 *
 * ?state=loading|error — 3-2 불러오는 중·불러오지 못했을 때(확인용) · ?state=no-goal — 3-2 공유 링크·목표 없음 ·
 * ?state=report-failed — 정보가 틀렸어요 시트에서 보내기가 실패했을 때
 * ?preview=muscle|diet — 3-2 다른 목표로 보기. 점수·순위·이유만 그 목표 기준으로 바꿔 보이고 내 목표 설정은 바꾸지 않는다.
 */
export default async function ProductPage({
  params,
  searchParams,
}: PageProps<"/product/[id]">) {
  const { id } = await params;
  const { state } = await searchParams;
  // 3-2 불러오는 중 확인용. 실제 로딩은 loading.tsx가 같은 화면을 그린다
  if (state === "loading") return <ProductLoading />;
  // 3-2 불러오지 못했을 때 확인용. 실제 실패는 error.tsx가 같은 화면을 그린다
  if (state === "error") return <ProductError />;

  const detail = await getProductDetail(id);
  if (!detail) notFound();
  // 이 서버 렌더(상세 조회 한 번)의 표식. 상세 조회 로그를 렌더마다 한 번만 보내는 데 쓴다(`ProductViewLog`)
  // 미리 보기 주소(`?state=`)는 확인용이라 실제 조회로 세지 않는다(「다른 목표로 보기」 `?preview=`는 실제 사용이라 센다)
  const counted = state !== "no-goal" && state !== "report-failed";
  const viewLog = counted && (
    <ProductViewLog productId={detail.id} viewId={crypto.randomUUID()} />
  );
  // 점수를 매기지 않는 종류(술 · 영유아식 · 환자용 식품)는 점수 자리 한 줄 + 성분값만(【최종】 9846:19469).
  // 성분이 모자라도 「점수 없음」(3-6)보다 먼저 판정한다
  if (detail.state === "SCORE_EXCLUDED") {
    const queryClient = getQueryClient();
    queryClient.setQueryData(productKeys.detail(id), detail);
    return (
      <HydrationBoundary state={dehydrate(queryClient)}>
        <ExcludedResultView
          id={id}
          failPreview={state === "report-failed"}
          counted={counted}
        />
        {viewLog}
      </HydrationBoundary>
    );
  }
  // 점수가 없는 제품은 3-6 아직 점수가 없는 제품(검색이나 기록에서)이 맡는다(기능명세). 3-6 주소로 옮기면 그 화면이
  // 상세를 다시 불러 조회수 · 최근 본 기록 · 분석 요청 자동 등록이 두 번 남아, 받은 상세로 이 자리에서 그린다
  if (!detail.goals)
    return (
      <>
        <NoScoreScreen
          product={detail}
          goal={(await readServerDeviceGoal()) ?? "WEIGHT_LOSS"}
        />
        {/* 「이 제품인가요?」에서 점수 없는 제품을 골라 왔으면 표식만 지운다(3-6에서 알릴지는 남은 질문 110) */}
        <PickMarksCleanup />
        {viewLog}
      </>
    );

  // 3-2 공유 링크·목표 없음: 목표를 고른 적 없는 사람은 다이어트 기준으로 보인다(디자인 메모 · ONB_008). 내 목표는 기기 쿠키다
  const deviceGoal = await readServerDeviceGoal();
  const noGoal = state === "no-goal" || deviceGoal === null;
  const goal: Goal = noGoal || !deviceGoal ? "diet" : SCREEN_GOAL[deviceGoal];
  // 더 맞는 제품은 내 목표 기준이다. 서버가 있다고 할 때만 목록을 부른다(단종 1위면 다음 순위 제품, RSLT_010).
  // 보조 구역이라 실패해도 3-2를 깨뜨리지 않고 빈 목록으로 그린다(「아직 찾지 못했어요」) — 다시 시도하면 상세 조회수가 또 오른다
  const betterStatus = detail.goals[API_GOAL[goal]].better.status;
  const alternatives =
    betterStatus === "AVAILABLE" || betterStatus === "NEXT_RANK"
      ? ((await getAlternativesFirstPage(id, API_GOAL[goal]).catch(() => null))
          ?.items ?? [])
      : [];

  const queryClient = getQueryClient();
  queryClient.setQueryData(productKeys.detail(id), detail);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <ProductResultView
        id={id}
        goal={goal}
        noGoal={noGoal}
        previewNoGoal={state === "no-goal"}
        alternatives={alternatives}
        failPreview={state === "report-failed"}
        counted={counted}
      />
      {viewLog}
    </HydrationBoundary>
  );
}
