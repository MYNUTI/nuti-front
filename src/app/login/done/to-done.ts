import type { LoginProvider } from "@/app/my/_fixtures";
import type { SignedInResult } from "@/lib/auth/progress";

import type { MovedRecords } from "./_fixtures";
import type { DoneState } from "./done-screen";

const PROVIDER: Record<SignedInResult["provider"], LoginProvider> = {
  KAKAO: "kakao",
  NAVER: "naver",
  GOOGLE: "google",
};

export type DoneView = {
  provider: LoginProvider;
  nickname: string | null;
  maskedEmail: string | null;
  records: MovedRecords;
  state: DoneState;
};

/** 앞 두 글자만 남기고 가린다(`ab***@kakao.com`). 서버가 가려 주지 않는다 */
export function maskEmail(email: string): string {
  const at = email.lastIndexOf("@");
  if (at <= 0) return "***";
  return `${email.slice(0, Math.min(2, at))}***${email.slice(at)}`;
}

/**
 * 로그인 · 가입 결과 → 5-6b. 처음 가입은 「옮겼어요」(옮긴 기록이 없으면 `empty`), 이미 가입한 계정은 「다시 로그인했어요」 ·
 * 「합친 기록」(합친 기록이 없으면 줄만 숨긴다). 서버 합계(`mergedRecordCount`)에는 목표 · 제보도 들어가 화면의 세 줄(최근 본 · 즐겨찾기 · 분석 요청)로 판단한다. 서버는 기록 옮기기 실패를 따로 알려 주지 않아(실패해도 로그인은 성공) 「옮기지 못했어요」는 쓰지 않는다
 */
export function toDoneView(result: SignedInResult): DoneView {
  const merged = result.merged;
  const records = {
    recent: merged?.history ?? 0,
    saved: merged?.savedProducts ?? 0,
    requests: merged?.analysisRequests ?? 0,
  };
  const moved = records.recent + records.saved + records.requests > 0;
  return {
    provider: PROVIDER[result.provider],
    nickname: result.user?.nickname ?? null,
    maskedEmail: result.user?.email ? maskEmail(result.user.email) : null,
    records,
    // 이미 가입한 계정은 합친 기록이 없어도 제목이 「다시 로그인했어요」다(기록 줄만 개수로 숨긴다 — `done-screen`)
    state: !result.newUser ? "returning" : moved ? "moved" : "empty",
  };
}

/**
 * 5-6b에서 기록 줄 · 부제를 보일지. 옮긴 · 합친 기록이 하나도 없으면 둘 다 숨긴다 — 이미 가입한 계정(`returning`)도 제목만
 * 「다시 로그인했어요」로 두고 「합쳤어요」 부제는 빼야 사실과 맞는다(【최종】 5-6b 메모 「0개면 줄 숨김」)
 */
export function doneSections(
  state: DoneState,
  records: MovedRecords,
): { records: boolean; subtitle: boolean } {
  const any = records.recent + records.saved + records.requests > 0;
  const withRecords = state === "moved" || state === "returning";
  return {
    records: withRecords && any,
    subtitle: state === "move-failed" || (withRecords && any),
  };
}
