"use client";

import Link from "next/link";

import { Button } from "@/components/common/button";
import { logEvent } from "@/lib/logging/track";
import { EmptyState } from "@/components/common/empty-state";
import { LabelLink } from "@/components/common/label-link";
import { ProductHero } from "@/components/common/product-hero";
import { SectionHeader } from "@/components/common/section-header";
import { IconChevronRight } from "@/components/icons";
import { useProductDetail } from "@/lib/product/queries";

import { formatNutrient } from "../nutrition-section";
import {
  ProductActions,
  ProductBottomBar,
  SaveButton,
  ShareButton,
} from "../product-actions";
import { PickNotice } from "../pick-notice";
import { ProductTopBar } from "../product-loading";
import { ProductPhoto } from "../product-photo";
import { ReportButton } from "../report-sheet";
import { toExcludedProduct, toPurchaseTap } from "../to-screen";
import { useResultViewLog } from "../use-result-view-log";
import { Band, CoupangPriceLine } from "./product-result";

/*
 * 3-2 제품 결과(점수를 매기지 않는 종류, 【최종】 9846:19469 · 메모 9846:19880). 술 · 영유아식 · 환자용 식품.
 * 문구는 「…카테고리예요」(12-18 기획 · DATA_004 · RSLT_008, 링크 미리보기도 같다).
 * 「3-2 제품 결과(영양성분 펼침)」에서 점수 자리를 한 줄로 바꾼 모양: 점수 링 · 순위 · 목표 칩 · 이유 · 더 맞는 제품이 없다.
 * 영양성분은 처음부터 8줄을 100g(100mL)당 값만 보인다(평가 말 · 막대 · 전환 칩 · 접기 없음).
 * 아래 고정 줄은 일반 3-2처럼 [비교함 담기] [쿠팡에서 보기](【최종】 10149:21911, 12-18 RSLT_009 — 옛 메모 9846:19880의
 * 「비교함 담기 없음」을 뒤집음). 쿠팡 상품이 이어져 있으면 가격 줄 · 고지도 다른 결과 화면과 같다(가격 줄은 그림에 숨긴
 * 레이어라 디자이너 확인, UI 플랜 「남은 질문」). 성분 값이 하나도 없으면 8줄 대신 빈 상태와 [영양성분표 찍어 보내기] → 3-7
 * (【최종】 10149:22152, CTRB_003 — 「100g당」 · 「정보가 틀렸어요」도 뺀다)
 */
export function ExcludedResultView({
  id,
  failPreview,
  counted,
}: {
  id: string;
  /** 확인용 `?state=report-failed` */
  failPreview: boolean;
  /** 실제로 본 것으로 세는지(확인용 주소면 false) */
  counted: boolean;
}) {
  const { data } = useProductDetail(id);
  // 처음부터 8줄을 다 보여 펼치기가 없다
  useResultViewLog({ productId: id, grade: null, enabled: counted });
  // 서버가 캐시에 넣어 둔 값이 늘 있다
  if (!data) return null;
  const product = toExcludedProduct(data);
  const { coupangUrl } = product;
  const noNutrients = product.nutrients.every((n) => n.value === null);

  return (
    <ProductActions
      product={{
        id: product.id,
        name: product.name,
        image: product.image?.src ?? null,
      }}
      saved={product.saved}
      grade={null}
      category={data.category?.code ?? undefined}
      previewing={false}
    >
      {/* 「이 제품인가요?」에서 왔으면 바코드를 이 제품으로 알리고 알림(3-2 바코드를 이 제품으로 이었을 때) */}
      <PickNotice productId={product.id} />
      <div className="flex min-h-dvh flex-col bg-bg-page pt-safe">
        <ProductTopBar />
        <main className="pb-[calc(76px+max(var(--safe-bottom),12px))]">
          <ProductHero
            meta={[product.brand, product.category].filter(Boolean).join(" · ")}
            name={product.name}
            image={
              <ProductPhoto key={product.image?.src} image={product.image} />
            }
          />

          <section
            aria-label="점수"
            className="flex flex-col gap-3 px-5 pt-4 pb-6"
          >
            {!product.coupangSoldOut && product.coupangPrice && (
              <CoupangPriceLine price={product.coupangPrice} />
            )}
            <div className="flex items-center gap-3.5">
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <p className="text-[16px] leading-[26px] font-medium text-text-strong">
                  점수를 매기지 않는 카테고리예요
                </p>
                {/* 【최종】 메모: → 5-4 점수는 어떻게 매기나(「점수를 매기지 않는 카테고리」 줄 — 5-4 그림의 제목) */}
                <Link
                  href="/grade-guide#score-excluded"
                  onClick={() =>
                    logEvent("grade_criteria_view", {
                      screen: "3-2",
                      props: { entry: "result" },
                    })
                  }
                  className="flex items-center text-[14px] leading-5 font-medium text-text-sub"
                >
                  점수 기준 보기
                  <IconChevronRight className="size-4" />
                </Link>
              </div>
              <div className="flex items-center gap-[18px] text-icon-default">
                <ShareButton
                  path={`/product/${product.id}`}
                  title={product.name}
                />
                <SaveButton />
              </div>
            </div>
          </section>

          <Band />

          <section aria-label="영양성분">
            <SectionHeader
              title="영양성분"
              description={noNutrients ? undefined : `100${product.unit}당`}
            />
            {noNutrients ? (
              <EmptyState
                title="영양성분 정보가 아직 없어요"
                description="포장의 영양성분표를 보내 주시면 운영팀이 확인해 채워요."
                actions={
                  <Button size="M" asChild>
                    <LabelLink
                      // 점수를 매기지 않는 종류는 요청해도 점수가 나오지 않아 3-6으로 안내하지 않는다
                      hideRequestHint
                      href={`/contribute/label?product=${encodeURIComponent(product.id)}`}
                      // 아래 고정 버튼 줄 · 비교함 바 위
                      toastClassName="bottom-[calc(65px+max(var(--safe-bottom),12px)+73px)]"
                    >
                      영양성분표 찍어 보내기
                    </LabelLink>
                  </Button>
                }
              />
            ) : (
              <dl className="pt-1 pb-2">
                {product.nutrients.map((n) => (
                  <div
                    key={n.key}
                    className="flex h-10 items-center justify-between px-5"
                  >
                    <dt className="text-body1-medium text-text-strong">
                      {n.label}
                    </dt>
                    <dd className="text-body1-medium text-text-strong">
                      {/* 값이 없는 성분만 「표시 없음」(술은 영양 표시 의무가 없어 대부분 이렇다) */}
                      {n.value === null
                        ? "표시 없음"
                        : formatNutrient(n.value, n.unit)}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </section>

          {!noNutrients && (
            <ReportButton productId={product.id} failPreview={failPreview} />
          )}

          {coupangUrl && (
            <p className="px-5 py-6 text-center text-caption text-text-sub">
              쿠팡 파트너스 활동의 일환으로,
              <br />
              이에 따른 일정액의 수수료를 제공받습니다.
            </p>
          )}
        </main>

        <ProductBottomBar
          coupangUrl={coupangUrl}
          soldOut={product.coupangSoldOut === true}
          purchaseTap={toPurchaseTap(data.purchase)}
        />
      </div>
    </ProductActions>
  );
}
