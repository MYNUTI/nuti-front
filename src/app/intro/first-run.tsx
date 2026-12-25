"use client";

import { useEffect } from "react";

import { readDeviceGoal } from "@/lib/goal/device";
import { visitSource } from "@/lib/logging/source";
import { logEvent } from "@/lib/logging/track";
import { rememberFirstRun } from "@/lib/onboarding/storage";

/** 0-4가 처음 뜬 시각을 기기에 남기고 그때 한 번 `onboarding_start`를 보낸다(ONB_001). 목표가 있으면 홈으로 가는 중이라 남기지 않는다(`LeaveIfGoal`) */
export function FirstRun() {
  useEffect(() => {
    if (!readDeviceGoal() && rememberFirstRun())
      logEvent("onboarding_start", {
        screen: "0-4",
        props: { source: visitSource() },
      });
  }, []);
  return null;
}
