import { Suspense } from "react";

import { PageLoading } from "@/components/common/page-loading";

import { HistoryHeaderFromUrl } from "./history-header-from-url";
import { HistoryHeader } from "./history-tabs";

// 4-1 · 4-3 · 4-4 기록을 서버에서 받는 동안. 위 줄 · 탭은 그대로 두고 고른 탭은 주소로 정한다
export default function Loading() {
  return (
    <PageLoading
      header={
        // 주소를 읽기 전(서버에서 그릴 때)에는 첫 탭으로 둔다
        <Suspense fallback={<HistoryHeader tab="recent" />}>
          <HistoryHeaderFromUrl />
        </Suspense>
      }
      status="line"
      tabBar
    />
  );
}
