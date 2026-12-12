import type { Metadata } from "next";
import { Suspense } from "react";

import { TabBar } from "@/components/common/tab-bar";
import { NoCameraSheet } from "@/components/scan/no-camera-sheet";
import { readServerDeviceGoal } from "@/lib/goal/device.server";
import { getHome } from "@/lib/home/server";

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

export const metadata: Metadata = { title: "홈" };

function Band() {
  return <div aria-hidden className="h-2 bg-bg-band" />;
}

/** 첫 방문 · 사용 중에 따라 자리가 바뀌는 마지막 띠와 「찾는 제품이 없나요?」(첫 방문은 분석 요청 아래, 사용 중은 위) */
function HomeTail({ using }: { using: boolean }) {
  return (
    <>
      {using && <Band />}
      <RequestSection />
      {!using && <Band />}
    </>
  );
}

/**
 * 띠 자리를 최근 본 제품 수(`GET /home`의 `viewedCount`, 0이면 첫 방문)로 정한다. 띠 하나 때문에 홈 전체가 응답을
 * 기다리지 않게 이 부분만 Suspense로 나중에 보낸다(그동안은 첫 방문 배치). 미리 보기 `?state=`면 부르지 않는다
 */
async function HomeTailFromServer({ state }: { state: unknown }) {
  if (state === "using" || state === "compare") return <HomeTail using />;
  // 계정 삭제 미리 보기는 첫 방문 구성이다
  if (state === "deleted") return <HomeTail using={false} />;
  const home = await getHome();
  return <HomeTail using={(home?.viewedCount ?? 0) > 0} />;
}

/*
 * 2-1 홈(【최종】). 목표 카드는 없다. 첫 방문 · 사용 중 · 로그인 안 함 · 계정 삭제가 모두 같은 배치이고,
 * 마지막 띠 자리만 다르다(첫 방문은 분석 요청 아래, 사용 중은 위).
 */
export default async function HomePage({ searchParams }: PageProps<"/home">) {
  /*
   * 내 목표는 기기 목표(쿠키)다. 고른 적이 없으면 다이어트(ONB_008).
   * 첫 방문 · 사용 중은 최근 본 제품 수(`GET /home`의 `viewedCount`)로 정한다(0이면 첫 방문, `HomeTailFromServer`).
   * 주소 값: ?guide=1 — 1-5 「이 목표로 시작」 바로 뒤라 2-1g 가이드를 띄운다.
   * 미리보기용 주소 값:
   *   ?state=using — 사용 중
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
        <Suspense fallback={<HomeTail using={false} />}>
          <HomeTailFromServer state={state} />
        </Suspense>
      </main>
      <TabBar />
      {guide === "1" && <HomeGuide />}
      {state === "deleted" && <DeletedToast />}
      {sheet === "no-camera" && <NoCameraSheet closeHref="/home" />}
    </>
  );
}
