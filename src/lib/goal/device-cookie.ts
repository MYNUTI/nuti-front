import type { Goal } from "@/lib/goal/types";

/*
 * 기기 목표 쿠키의 이름과 값 검사. 서버 렌더(`device.server.ts`)와 브라우저(`device.ts`)가 함께 쓴다.
 * `device.ts`는 React 훅(`useDeviceGoal`)을 담아 서버 컴포넌트가 불러올 수 없어 따로 둔다
 */

/**
 * 내 목표는 기기에 둔다(v3 기능명세 ONB_004 · ACCT_002). 서버 렌더도 같은 값을 읽도록 localStorage가 아니라 쿠키에 둔다
 */
export const DEVICE_GOAL_COOKIE = "nuti_goal";

/**
 * 「계정 저장 대기」 표시(ACCT_002 · ONB_009, 12-17 기획). 계정 목표 저장이 실패하면 남기고, 다음에 앱을 열거나
 * 로그인할 때 기기 목표를 계정에 다시 저장한 뒤 지운다. 값은 `1`
 */
export const GOAL_PENDING_COOKIE = "nuti_goal_pending";

export function isGoal(value: unknown): value is Goal {
  return value === "WEIGHT_LOSS" || value === "MUSCLE_GAIN";
}
