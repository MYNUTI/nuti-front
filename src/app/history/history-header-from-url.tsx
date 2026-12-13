"use client";

import { useSearchParams } from "next/navigation";

import { toHistoryTab } from "./history-tab";
import { HistoryHeader } from "./history-tabs";

/** 기록 뼈대의 위 줄. 뼈대는 주소 값을 받지 못해 브라우저 주소로 고른 탭을 정한다(page.tsx와 같은 `toHistoryTab`) */
export function HistoryHeaderFromUrl() {
  return <HistoryHeader tab={toHistoryTab(useSearchParams().get("tab"))} />;
}
