import { toKstIso } from "@/lib/api/kst";
import type { ConsentState } from "@/lib/consent/types";

const MONTH_DAY = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  month: "long",
  day: "numeric",
});

/** 내 동의(`GET · PUT /me/consents` 응답)에서 광고성 정보를 동의 · 철회한 시각(시간대 없는 한국 시각) */
export function adsConsentChangedAt(consents: ConsentState[] | undefined) {
  return consents?.find((c) => c.item === "MARKETING")?.changedAt ?? null;
}

/*
 * 광고성 정보 수신 동의 · 철회 결과 알림(법 의무 — 바꾼 날짜를 알린다). 5-6c(가입 중 동의) · 5-5b(동의 관리)가 쓴다.
 * 문장은 12-21 대표 결정, 날짜는 서버에 기록된 날짜를 한국 시간으로 쓴다(ACCT_007 12-29).
 * changedAt이 없으면(응답 전 · 조회 실패 · 미리보기) 지금을 한국 날짜로 쓴다. 알리는 것 자체가 의무라 빼지 않는다.
 * 알림 띠(Toast)는 마운트 뒤에 문장을 그려, 서버 · 브라우저 날짜가 달라도 hydration이 어긋나지 않는다.
 */
export function adsConsentMessage(
  agreed: boolean,
  changedAt: string | null,
  now = new Date(),
) {
  const date = MONTH_DAY.format(
    changedAt ? new Date(toKstIso(changedAt)) : now,
  );
  return agreed
    ? `${date} 마이뉴티 광고성 정보 수신에 동의했어요`
    : `${date} 마이뉴티 광고성 정보 수신을 철회했어요`;
}
