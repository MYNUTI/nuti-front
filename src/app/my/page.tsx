import type { Metadata } from "next";

import { TabBar } from "@/components/common/tab-bar";
import { readServerDeviceGoal } from "@/lib/goal/device.server";

import { FIXTURE_ACCOUNT, FIXTURE_BODY_KCAL, type MyInfo } from "./_fixtures";
import { SCREEN_GOAL } from "./goals";
import { MyScreen, type MyNotice } from "./my-screen";
import { toGoal } from "./to-goal";

export const metadata: Metadata = { title: "내 정보" };

/*
 * 5-1 내 정보(【최종】). 로그인 전 · 로그인 후 · 내 몸에 맞춘 뒤 · 목표를 바꾼 뒤가 모두 같은 배치이고,
 * 맨 위(로그인 권유 상자 ↔ 계정 줄)와 줄 값 · 알림 띠만 다르다.
 */
export default async function MyPage({ searchParams }: PageProps<"/my">) {
  /*
   * 지금 목표는 기기 목표(쿠키)다. 주소 값:
   *   ?from=diet|muscle — 5-2에서 바꾸기 전 목표: 알림 「(목표)로 바꿨어요 · 되돌리기」
   *   ?notice=body — 5-7b에서 몸 정보를 저장하고 옴: 알림 「내 몸에 맞춰 점수를 다시 계산했어요」(띄우면 주소에서 뺀다)
   * 미리보기용 값. 실제 로그인 상태는 브라우저 토큰(`useIsLoggedIn`), 계정은 마이 요약(`GET /me/summary`)으로 정한다.
   * 몸 정보 칼로리 기준은 로그인하고 동의했으면 `GET /me/body-profile`로 받는다(API 플랜 12-24).
   *   ?state=login — 로그인 후
   *   ?state=body — 로그인 후 + 내 몸에 맞춘 뒤(5-7b에서 돌아옴): 알림 「내 몸에 맞춰 점수를 다시 계산했어요」
   */
  const { state, from, notice: noticeParam } = await searchParams;
  // 고른 적이 없으면 다이어트(ONB_008)
  const goal = SCREEN_GOAL[(await readServerDeviceGoal()) ?? "WEIGHT_LOSS"];
  const previous = toGoal(from);

  const info: MyInfo = {
    account: state === "login" || state === "body" ? FIXTURE_ACCOUNT : null,
    goal,
    bodyKcal: state === "body" ? FIXTURE_BODY_KCAL : null,
  };
  const notice: MyNotice | null =
    state === "body" || noticeParam === "body"
      ? { kind: "body" }
      : previous && previous !== goal
        ? { kind: "goal", previous }
        : null;

  return (
    <>
      <MyScreen info={info} notice={notice} />
      <TabBar />
    </>
  );
}
