import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { readServerDeviceGoal } from "@/lib/goal/device.server";
import { getProductDetail } from "@/lib/product/server";

import { ProductViewLog } from "@/app/product/[id]/product-view-log";

import { NoScoreScreen, type NoScorePreview } from "./no-score-screen";

export async function generateMetadata({
  params,
}: PageProps<"/contribute/product/[id]">): Promise<Metadata> {
  const { id } = await params;
  return {
    title: (await getProductDetail(id))?.name ?? "아직 점수가 없는 제품",
  };
}

const PREVIEWS: readonly unknown[] = ["others", "mine", "alone"];

/*
 * 3-6 아직 점수가 없는 제품의 주소. 목록은 3-2 주소(`/product/[id]`)로 열고 3-2가 점수가 없으면 그 자리에서 같은
 * 화면을 그려, 이 주소는 미리 보기 · 직접 연 주소에만 쓴다.
 * 미리 보기 주소 값: ?state=others · mine — 먼저 요청 · 이미 요청, ?state=alone — 같은 종류 제품 0개
 */
export default async function NoScorePage({
  params,
  searchParams,
}: PageProps<"/contribute/product/[id]">) {
  const { id } = await params;
  const { state } = await searchParams;
  const detail = await getProductDetail(id);
  // 점수 제외 종류는 3-2처럼 디자인이 나올 때까지 없는 제품으로 본다(API 플랜 「남은 질문」)
  if (!detail || detail.state === "SCORE_EXCLUDED") notFound();
  // 점수가 생긴 제품(분석이 끝남)은 3-2로 보낸다
  if (detail.goals) redirect(`/product/${encodeURIComponent(id)}`);

  return (
    <>
      <NoScoreScreen
        product={detail}
        goal={(await readServerDeviceGoal()) ?? "WEIGHT_LOSS"}
        preview={PREVIEWS.includes(state) ? (state as NoScorePreview) : null}
      />
      {/* 미리 보기 주소(`?state=`)는 확인용이라 실제 조회로 세지 않는다 */}
      {!PREVIEWS.includes(state) && (
        <ProductViewLog productId={detail.id} viewId={crypto.randomUUID()} />
      )}
    </>
  );
}
