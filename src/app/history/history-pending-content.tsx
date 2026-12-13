"use client";

import { LoadingLine } from "@/components/common/loading-line";

import { type HistoryTab, usePendingHistoryTab } from "./history-tabs";

/** 다른 탭으로 가는 중이면 지금 탭 내용 대신 「불러오는 중」(각 탭의 불러오는 중과 같은 모양) */
export function HistoryPendingContent({
  tab,
  children,
}: {
  tab: HistoryTab;
  children: React.ReactNode;
}) {
  const pending = usePendingHistoryTab();
  if (pending === null || pending === tab) return children;
  return <LoadingLine />;
}
