import type { Metadata } from "next";

import { TabBar } from "@/components/common/tab-bar";
import { NoCameraSheet } from "@/components/scan/no-camera-sheet";
import { readServerDeviceGoal } from "@/lib/goal/device.server";
import { publicPage } from "@/lib/seo";

import { FIXTURE_COMPARE_NOTICE } from "./_fixtures";
import { CompareNotice, CompareNoticePreview } from "./compare-notice";
import { DeletedToast } from "./deleted-toast";
import { HomeGuide } from "./home-guide";
import { PopularSection } from "./popular-section";
import {
  CategorySection,
  RequestSection,
  SearchSection,
  SellerSection,
} from "./home-sections";

export const metadata: Metadata = publicPage("/home", {
  title: { absolute: "마이뉴티 - 내 목표에 맞춘 식품 영양성분 점수" },
  description:
    "가공식품을 검색하거나 종류별로 골라, 다이어트 · 근육 증가 목표에 맞춘 영양성분 점수를 확인해 보세요.",
});

function Band() {
  return <div aria-hidden className="h-2 bg-bg-band" />;
}

/*
 * 2-1 홈(【최종】). 목표 카드는 없다. 첫 방문 · 사용 중 · 로그인 안 함 · 계정 삭제가 모두 같은 배치다(메모 「최근 본 제품이
 * 있든 없든 이 그림 하나」).
 */
export default async function HomePage({ searchParams }: PageProps<"/home">) {
  /*
   * 내 목표는 기기 목표(쿠키)다. 고른 적이 없으면 다이어트(ONB_008).
   * 주소 값: ?guide=1 — 1-5 「이 목표로 시작」 바로 뒤라 2-1g 가이드를 띄운다.
   * 미리보기용 주소 값:
   *   ?state=compare — 사용 중 + 비교함 안내 줄을 디자인 값으로 늘 띄움(실제 안내는 비교함 저장소로 정한다)
   *   ?state=deleted — 계정 삭제 뒤: 첫 방문 + 알림 「계정을 삭제했어요」. 5-5 계정 삭제가 탈퇴한 뒤 실제로도 이 주소로
   *     보낸다(익명 ID를 새로 만들어 실제로도 첫 방문이라 미리보기 구성과 같다). 알림을 띄우면 주소에서 뺀다(`DeletedToast`)
   * 미리보기가 아닌 값: ?sheet=no-camera — 스캔이 카메라를 못 여는 곳(앱 안 브라우저·PC)이라 보낸 안내 시트
   */
  const { guide, state, sheet } = await searchParams;
  const apiGoal = (await readServerDeviceGoal()) ?? "WEIGHT_LOSS";

  return (
    <>
      <main className="flex flex-col bg-bg-page pt-safe pb-[calc(80px+var(--safe-bottom))]">
        <h1 className="sr-only">홈</h1>
        <SearchSection />
        {state === "compare" ? (
          <CompareNoticePreview notice={FIXTURE_COMPARE_NOTICE} />
        ) : (
          <CompareNotice />
        )}
        <CategorySection />
        <Band />
        <PopularSection goal={apiGoal} />
        <Band />
        <SellerSection />
        {/* 【최종】 메모: 최근 본 제품이 있든 없든 한 그림. 판매처 → 띠 → 찾는 제품이 없나요? */}
        <Band />
        <RequestSection />
      </main>
      <TabBar />
      {guide === "1" && <HomeGuide />}
      {state === "deleted" && <DeletedToast />}
      {sheet === "no-camera" && <NoCameraSheet closeHref="/home" />}
    </>
  );
}
