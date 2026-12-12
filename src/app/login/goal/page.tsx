import type { Metadata } from "next";

import { SCREEN_GOAL } from "@/app/my/goals";
import { BackButton } from "@/components/common/back-button";
import { TopBar } from "@/components/common/top-bar";
import { readServerDeviceGoal } from "@/lib/goal/device.server";

import { SignupGoalForm } from "./signup-goal-form";

export const metadata: Metadata = { title: "목표 고르기" };

/*
 * 5-6c 목표 고르기(가입 중, 【최종】). 5-6 가입 동의에서 가입을 마친 뒤 모든 가입자가 본다. 뒤로(‹)는 5-6.
 * 5-6이 이 탭에 둔 가입 결과(몸 정보 · 광고성 정보 동의)를 읽는다. 가입하지 않고 주소로 오면 5-1 마이로 보낸다.
 */
export default async function Page() {
  // 처음 고른 카드는 이 기기의 목표(쿠키)다. 고른 적이 없으면 고른 카드 없이 시작한다
  const deviceGoal = await readServerDeviceGoal();
  return (
    <div className="flex min-h-dvh flex-col bg-bg-page pt-safe">
      <TopBar left={<BackButton fallbackHref="/login/agree" />} />
      <SignupGoalForm goal={deviceGoal ? SCREEN_GOAL[deviceGoal] : undefined} />
    </div>
  );
}
