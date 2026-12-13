import type { Metadata } from "next";

import { SCREEN_GOAL } from "@/app/my/goals";
import { readServerDeviceGoal } from "@/lib/goal/device.server";

import { ConsentScreen } from "./consent-screen";

export const metadata: Metadata = { title: "동의 관리" };

/*
 * 5-5b 동의 관리(【최종】). 5-5 설정의 「개인정보 › 동의 관리」에서 온다. 뒤로(‹)는 5-5.
 * 로그인 전에는 토글 3개가 흐리고 「로그인하기」가 있다(무엇을 눌러도 5-6a). 로그인 후에는 토글로 켜고 끈다.
 */
export default async function Page({
  searchParams,
}: PageProps<"/settings/consent">) {
  // 로그인 상태는 브라우저 토큰으로 정한다(`useIsLoggedIn`). 미리보기: ?state=login — 로그인 후(API를 부르지 않는다)
  const { state } = await searchParams;
  const deviceGoal = await readServerDeviceGoal();
  return (
    <ConsentScreen
      previewLoggedIn={state === "login"}
      goal={deviceGoal ? SCREEN_GOAL[deviceGoal] : undefined}
    />
  );
}
