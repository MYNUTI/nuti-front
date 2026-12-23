"use client";

import { useEffect } from "react";

import { readDeviceGoal } from "@/lib/goal/device";
import { rememberFirstRun } from "@/lib/onboarding/storage";

/** 0-4가 처음 뜬 시각을 기기에 남긴다(ONB_001). 목표가 있으면 홈으로 가는 중이라 남기지 않는다(`LeaveIfGoal`) */
export function FirstRun() {
  useEffect(() => {
    if (!readDeviceGoal()) rememberFirstRun();
  }, []);
  return null;
}
