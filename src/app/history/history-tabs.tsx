"use client";

import Link from "next/link";

import {
  LinkPendingMark,
  usePendingLinkId,
} from "@/components/common/link-pending";
import { TopBar, TopBarButton } from "@/components/common/top-bar";
import { IconSearch } from "@/components/icons";
import { cn } from "@/lib/utils";

import type { HistoryTab } from "./history-tab";

export type { HistoryTab };

const TABS: { tab: HistoryTab; label: string; href: string }[] = [
  { tab: "recent", label: "최근 본 제품", href: "/history" },
  { tab: "saved", label: "즐겨찾기", href: "/history?tab=saved" },
  { tab: "requests", label: "분석 요청", href: "/history?tab=requests" },
];

/**
 * 탭으로 가는 중이면 그 탭. 같은 화면에서 주소 값만 바뀌어 Next가 뼈대를 보이지 않아, 누르는 즉시 탭 밑줄을 옮기고
 * 내용 자리에 「불러오는 중」을 보이는 데 쓴다(`HistoryPendingContent`)
 */
export function usePendingHistoryTab(): HistoryTab | null {
  const id = usePendingLinkId();
  return TABS.find((t) => `history:${t.tab}` === id)?.tab ?? null;
}

/* 4-1 · 4-3 · 4-4 위 줄 「기록」 + 검색, 탭 3칸(최근 본 제품 · 즐겨찾기 · 분석 요청). 탭은 주소(`?tab=`)로 바꾼다 */
export function HistoryHeader({ tab: currentTab }: { tab: HistoryTab }) {
  const tab = usePendingHistoryTab() ?? currentTab;
  return (
    <>
      <TopBar
        root
        title="기록"
        right={
          <TopBarButton asChild aria-label="검색">
            <Link href="/search">
              <IconSearch />
            </Link>
          </TopBarButton>
        }
      />
      <nav aria-label="기록" className="flex border-b border-line-default">
        {TABS.map((t) => {
          const current = t.tab === tab;
          return (
            <Link
              key={t.tab}
              href={t.href}
              replace
              scroll={false}
              aria-current={current ? "page" : undefined}
              className={cn(
                "flex h-12 flex-1 items-center justify-center",
                current
                  ? "-mb-px border-b-2 border-text-strong text-body1-bold text-text-strong"
                  : "text-body1-medium text-text-sub",
              )}
            >
              {t.label}
              <LinkPendingMark id={`history:${t.tab}`} />
            </Link>
          );
        })}
      </nav>
    </>
  );
}
