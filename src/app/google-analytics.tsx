"use client";

import { usePathname } from "next/navigation";
import Script from "next/script";
import { useEffect, useRef } from "react";

import { isAutomatedBrowser } from "@/lib/analytics/automated-browser";
import {
  getMeasurementId,
  hasStartedAnalytics,
  readOptOut,
  trackPageView,
} from "@/lib/analytics/ga";
import { useAnalyticsOptOut } from "@/lib/analytics/use-opt-out";

/*
 * Google 애널리틱스를 모든 화면에 붙인다. 화면 이동은 주소의 경로가 바뀔 때만 센다(「?」 뒤만 바뀌는
 * 시트·미리보기 열기는 같은 화면). 측정 ID가 없거나 「이용 통계 보내지 않기」를 켰으면 gtag.js도 부르지 않는다.
 * 자동 점검 브라우저(`isAutomatedBrowser`)도 부르지 않는다
 */
export function GoogleAnalytics() {
  const id = getMeasurementId();
  const optedOut = useAnalyticsOptOut(true);
  const pathname = usePathname();
  const previous = useRef<string | null>(null);

  useEffect(() => {
    if (!id || optedOut || readOptOut() || isAutomatedBrowser()) return;
    previous.current = trackPageView(id, previous.current);
  }, [id, optedOut, pathname]);

  // 이미 불러온 gtag.js는 끄기 값을 나중에 세워도 자동 이벤트를 계속 보낸다. 이 탭이든 다른 탭이든 끄면,
  // GA를 시작한 탭은 보이는 동안 새로 고쳐 처음부터 부르지 않게 한다. 저장에 실패하면 끔 자체가 바뀌지 않아
  // 여기까지 오지 않는다(writeOptOut)
  useEffect(() => {
    if (!optedOut || !hasStartedAnalytics()) return;
    const reloadWhenVisible = () => {
      if (document.visibilityState === "visible") window.location.reload();
    };
    reloadWhenVisible();
    document.addEventListener("visibilitychange", reloadWhenVisible);
    return () =>
      document.removeEventListener("visibilitychange", reloadWhenVisible);
  }, [optedOut]);

  // 서버 렌더와 첫 그리기는 optedOut이 true라 여기서 서버와 브라우저의 결과가 갈리지 않는다
  if (!id || optedOut || isAutomatedBrowser()) return null;
  return (
    <Script
      src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`}
      strategy="afterInteractive"
    />
  );
}
