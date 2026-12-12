import type { Metadata } from "next";

import { SCREEN_GOAL } from "@/app/my/goals";
import { toGoal } from "@/app/my/to-goal";
import { BackButton } from "@/components/common/back-button";
import { TopBar } from "@/components/common/top-bar";
import { readServerDeviceGoal } from "@/lib/goal/device.server";

import { AgreeForm } from "./agree-form";

export const metadata: Metadata = { title: "가입 동의" };

/*
 * 5-6 가입 동의(【최종】). 5-6a에서 처음 가입하는 계정으로 로그인한 뒤 온다. 뒤로(‹)는 5-6a.
 */
export default async function Page({
  searchParams,
}: PageProps<"/login/agree">) {
  /*
   * 목표 줄의 목표는 이 기기의 목표(쿠키)다. 고른 적이 없으면 목표 이름을 쓰지 않는다(공유 링크로 처음 온 사람).
   * 가입 토큰은 콜백이 이 탭에 둔다(`readPendingSignup`). 미리보기 주소 값:
   *   ?goal=diet|muscle|none — 목표 줄을 그 값으로
   *   ?state=failed — 가입 처리가 실패했을 때(체크는 그대로, 문장만)
   */
  const { goal, state } = await searchParams;
  const deviceGoal = await readServerDeviceGoal();
  return (
    <div className="flex min-h-dvh flex-col bg-bg-page pt-safe">
      <TopBar left={<BackButton fallbackHref="/login" />} />
      <AgreeForm
        goal={
          goal === "none"
            ? undefined
            : (toGoal(goal) ??
              (deviceGoal ? SCREEN_GOAL[deviceGoal] : undefined))
        }
        failed={state === "failed"}
      />
    </div>
  );
}
