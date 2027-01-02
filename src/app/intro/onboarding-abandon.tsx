"use client";

import { useEffect } from "react";

import { readDeviceGoal } from "@/lib/goal/device";
import { logEvent } from "@/lib/logging/track";
import { firstRunElapsedMs } from "@/lib/onboarding/storage";

// 페이지를 연 동안 한 번만 보낸다(다른 앱을 오갈 때마다 세지 않게)
let settled = false;

/** 「다른 브라우저로 열기」를 누른 순간 부른다. 새 브라우저에서 이어 가는 사람이라 이탈로 세지 않는다(LOG_003 12-30) */
export function skipOnboardingAbandon() {
  settled = true;
}

/**
 * 0-4 · 0-4b · 1-5에서 목표를 고르지 않고 떠남(`onboarding_abandon`). 휴대폰은 앱을 닫을 때 알려 주지 않아 화면이
 * 가려질 때 보낸다. 잠깐 다른 앱을 보고 돌아온 사람도 들어가지만, 같은 세션 안에 `onboarding_complete`가 뒤따르면 서버가
 * 이탈에서 빼기로 했다(LOG_003 12-30)
 */
export function OnboardingAbandon({ screen }: { screen: string }) {
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState !== "hidden" || settled || readDeviceGoal())
        return;
      settled = true;
      logEvent("onboarding_abandon", {
        screen,
        props: { last_screen: screen, elapsed_ms: firstRunElapsedMs() },
      });
    };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [screen]);
  return null;
}
