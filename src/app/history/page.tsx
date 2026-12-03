import type { Metadata } from "next";
import { Suspense } from "react";

import { TabBar } from "@/components/common/tab-bar";
import { readServerDeviceGoal } from "@/lib/goal/device.server";
import { getHome } from "@/lib/home/server";

import { fixtureNeedsLabel, fixtureRequests, fixtureSaved } from "./_fixtures";
import { HistoryHeader, type HistoryTab } from "./history-tabs";
import { HomeScreenPrompt } from "./home-screen-prompt";
import { RecentTab } from "./recent-tab";
import { RequestsTab } from "./requests-tab";
import { SavedTab } from "./saved-tab";

export const metadata: Metadata = {
  title: "내 기록",
};

const BANDS = ["1", "2", "3", "4", "5"] as const;

/*
 * 기록 탭. `?tab=` 없음 — 4-1 최근 본 제품 · `saved` — 4-4 즐겨찾기 · `requests` — 4-3 분석 요청(`&sent=request · photo`면 보낸 뒤 알림).
 * 4-1은 `?band=1~5`로 점수 구간을 거른다(점수 고르기 시트). 미리 보기 `?state=empty · error`, 홈 화면에 추가 시트 `?prompt=android · ios · samsung`
 */
export default async function HistoryPage({
  searchParams,
}: PageProps<"/history">) {
  const query = await searchParams;
  const tab: HistoryTab =
    query.tab === "saved" || query.tab === "requests" ? query.tab : "recent";
  const band = BANDS.find((b) => b === query.band);
  const state = typeof query.state === "string" ? query.state : undefined;

  const preview = state === "empty" || state === "error" ? state : null;
  const promptPreview =
    query.prompt === "android" ||
    query.prompt === "ios" ||
    query.prompt === "samsung"
      ? query.prompt
      : null;

  return (
    <main className="flex flex-1 flex-col bg-bg-page pt-safe pb-[calc(57px+var(--safe-bottom))]">
      <HistoryHeader tab={tab} />
      {tab === "recent" ? (
        <RecentTab
          serverGoal={(await readServerDeviceGoal()) ?? "WEIGHT_LOSS"}
          band={band ? (Number(band) as 1 | 2 | 3 | 4 | 5) : null}
          preview={preview}
        />
      ) : tab === "saved" ? (
        <SavedTab
          initialItems={state === "empty" ? [] : fixtureSaved()}
          goalLabel="다이어트"
          error={state === "error"}
        />
      ) : (
        <RequestsTab
          state={state === "error" ? "error" : "ok"}
          requests={state === "empty" ? [] : fixtureRequests()}
          needsLabel={fixtureNeedsLabel()}
          // 3-6 제품 요청하기(`request`) · 3-7x · 3-8 이 사진 그대로 보내기(`photo`)
          sent={
            query.sent === "request" || query.sent === "photo"
              ? query.sent
              : null
          }
        />
      )}
      {promptPreview ? (
        <HomeScreenPrompt hasItems preview={promptPreview} />
      ) : (
        // 시트 하나 때문에 기록 화면이 `GET /home`을 기다리지 않게 이 부분만 나중에 보낸다(2-1 홈의 띠와 같다)
        <Suspense fallback={null}>
          <HomeScreenPromptFromServer emptyPreview={preview !== null} />
        </Suspense>
      )}
      <TabBar />
    </main>
  );
}

/**
 * 메모: 즐겨찾기나 본 제품이 1개 이상일 때만 홈 화면에 추가 시트를 띄운다. 본 제품 수(`GET /home`의 `viewedCount`)로
 * 정한다(즐겨찾기한 제품은 대개 본 제품이라 즐겨찾기 수를 따로 부르지 않는다). 못 받으면 띄우지 않는다.
 * 미리 보기 `?state=empty · error`는 빈 기록이라 부르지 않는다
 */
async function HomeScreenPromptFromServer({
  emptyPreview,
}: {
  emptyPreview: boolean;
}) {
  const hasItems = !emptyPreview && ((await getHome())?.viewedCount ?? 0) > 0;
  return <HomeScreenPrompt hasItems={hasItems} preview={null} />;
}
