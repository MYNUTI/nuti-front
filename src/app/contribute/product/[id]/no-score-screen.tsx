import Image from "next/image";
import Link from "next/link";

import { GOAL_LABEL, SCREEN_GOAL } from "@/app/my/goals";
import { BottomCta } from "@/components/common/bottom-cta";
import { Button } from "@/components/common/button";
import { LabelLink } from "@/components/common/label-link";
import { ProductRow } from "@/components/common/product-row";
import { SectionHeader } from "@/components/common/section-header";
import { StatusTag } from "@/components/common/status-tag";
import { TopBarButton } from "@/components/common/top-bar";
import { IconBack, IconSearch } from "@/components/icons";
import type { Goal } from "@/lib/goal/types";
import type { ProductResult } from "@/lib/product/types";
import { getRankingTop } from "@/lib/ranking/server";
import { isRemoteImage } from "@/lib/utils";

import { ReportAction } from "./report-action";
import { toSimilar } from "./to-similar";

/** 같은 종류에서 점수가 있는 제품 수(점수 높은 순) */
const SIMILAR_SIZE = 3;

const REQUESTED_TEXT = {
  others: "먼저 요청한 분이 있었어요. 분석이 끝나면 바로 볼 수 있어요.",
  mine: "이미 요청하셨어요. 분석이 끝나면 바로 볼 수 있어요.",
} as const;

/** 미리 보기 주소 값(`?state=`). 먼저 요청 · 이미 요청은 응답에 없어(API 플랜 「API가 없는 값」) 미리 보기로만 보인다 */
export type NoScorePreview = "others" | "mine" | "alone";

/*
 * 3-6 아직 점수가 없는 제품(검색이나 기록에서, 【최종】 ③ 9306:11618) — 2-4 검색 결과 · 4-1 내 기록에서 「점수 없음」
 * 제품을 누르면 여는 전체 화면(시트가 아니다). 위 줄은 뒤로(→ 2-1 홈) · 검색만(점수가 없어 ♡ · 공유 없음).
 * 제품 머리(사진 96 · 브랜드 · 이름 · 「점수 없음」) · 「아직 점수가 없는 제품이에요」, 같은 종류에서 점수가 있는 제품
 * (0개면 숨김), 「정보 수정 요청」(→ 정보가 틀렸어요 시트), 아래 고정 「영양성분표 찍고 점수 보기」(→ 3-7).
 * 3-2 주소(`/product/[id]`)와 이 화면 주소(`/contribute/product/[id]`)가 받은 상세로 함께 그린다
 */
export async function NoScoreScreen({
  product,
  goal,
  preview = null,
}: {
  product: ProductResult;
  /** 내 목표(기기 목표, 고른 적이 없으면 다이어트). 같은 종류 순위의 기준 */
  goal: Goal;
  preview?: NoScorePreview | null;
}) {
  // 순위가 열리지 않은 종류는 빈 목록이다. 보조 구역이라 그 밖의 실패도 화면을 깨뜨리지 않고 0개처럼 숨긴다
  // (다시 시도하려면 새로고침인데 상세 조회수가 또 오른다 — 3-2 더 맞는 제품과 같다)
  const similar =
    preview === "alone" || !product.category?.code
      ? []
      : toSimilar(
          await getRankingTop(product.category.code, goal, SIMILAR_SIZE).catch(
            () => [],
          ),
        );
  const requested = preview === "others" || preview === "mine" ? preview : null;
  const image = product.imageUrl;

  return (
    <main className="flex flex-1 flex-col bg-bg-page pt-safe pb-[calc(76px+max(var(--safe-bottom),12px))]">
      {/* 먼저 보이는 3-2 뼈대(`ProductTopBar`)와 같은 높이라 불러온 뒤 ‹와 내용이 움직이지 않는다 */}
      <header className="flex h-17 items-center justify-between px-1 pt-3">
        {/* 【최종】 메모: 뒤로(‹) → 2-1 홈. 이전 화면은 기기 뒤로 가기로 */}
        <TopBarButton asChild aria-label="홈으로">
          <Link href="/home">
            <IconBack />
          </Link>
        </TopBarButton>
        <TopBarButton asChild aria-label="검색">
          <Link href="/search">
            <IconSearch />
          </Link>
        </TopBarButton>
      </header>

      <div className="flex items-center gap-4 px-5 pt-2 pb-4">
        <span className="relative size-24 shrink-0 overflow-hidden rounded-md bg-bg-tint">
          <Image
            src={image ?? "/common/no-photo.png"}
            fill
            sizes="96px"
            alt=""
            unoptimized={image ? isRemoteImage(image) : false}
            className={image ? "object-contain" : "object-cover"}
          />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          {product.brandLine && (
            <p className="truncate text-body2 text-text-sub">
              {product.brandLine}
            </p>
          )}
          <h1 className="text-title2 wrap-anywhere break-keep text-text-strong">
            {product.name}
          </h1>
          <p className="pt-2">
            <StatusTag status="noScore" />
          </p>
        </div>
      </div>
      <div className="flex flex-col gap-1.5 px-5 pb-4">
        <p className="text-title2 text-text-strong">
          아직 점수가 없는 제품이에요
        </p>
        {requested && (
          <p className="text-body2 text-text-sub">
            {REQUESTED_TEXT[requested]}
          </p>
        )}
      </div>

      {similar.length > 0 && (
        <>
          <div aria-hidden className="h-2 bg-bg-band" />
          <section aria-labelledby="similar-title">
            <SectionHeader
              title={
                <span id="similar-title">같은 종류에서 점수가 있는 제품</span>
              }
              description={`${GOAL_LABEL[SCREEN_GOAL[goal]]} 목표`}
            />
            <ul>
              {similar.map((p) => (
                <li key={p.id}>
                  <ProductRow
                    href={`/product/${encodeURIComponent(p.id)}`}
                    brand={p.brand}
                    name={p.name}
                    meta={p.meta}
                    score={p.score}
                    image={
                      p.image && (
                        <Image
                          src={p.image}
                          width={128}
                          height={128}
                          sizes="56px"
                          alt=""
                          unoptimized={isRemoteImage(p.image)}
                        />
                      )
                    }
                  />
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
      <ReportAction productId={product.id} />

      <BottomCta className="fixed-app bottom-0 z-20">
        <Button kind="primary" className="flex-1" asChild>
          <LabelLink
            href={`/contribute/label?product=${encodeURIComponent(product.id)}`}
            // 이 화면의 다른 알림(고르기 · 정보 수정 요청)과 같은 자리라야 겹쳐 떠도 어긋나지 않는다
            toastClassName="bottom-[calc(76px+max(var(--safe-bottom),12px))]"
          >
            영양성분표 찍고 점수 보기
          </LabelLink>
        </Button>
      </BottomCta>
    </main>
  );
}
