"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

import { trackPath, trackReturn } from "@/lib/logging/entry";
import { isLoggingEnabled } from "@/lib/logging/track";
import { leaveVisit, trackVisit } from "@/lib/logging/visit";

/**
 * 화면을 옮기거나 가리거나 돌아올 때 방문 기록을 잇는다(`first_visit` · `app_return_open` · `session_end`).
 * 바로 전 화면도 적어 둔다(`ranking_view`의 `entry`)
 */
export function VisitTracker() {
  const pathname = usePathname();
  useEffect(() => {
    const onPopState = () => trackReturn(window.location.pathname);
    // Next가 화면을 바꾸기 전에 적으려고 먼저 받는다
    window.addEventListener("popstate", onPopState, true);
    return () => window.removeEventListener("popstate", onPopState, true);
  }, []);
  useEffect(() => trackPath(pathname), [pathname]);
  useEffect(() => {
    if (!isLoggingEnabled()) return;
    // 가려진 채 열린 탭은 보일 때 센다
    if (document.visibilityState === "visible") trackVisit(pathname);
    const onChange = () =>
      document.visibilityState === "visible"
        ? trackVisit(pathname)
        : leaveVisit();
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, [pathname]);
  return null;
}
