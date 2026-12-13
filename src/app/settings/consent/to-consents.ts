import type {
  ConsentState,
  OptionalConsentItemCode,
} from "@/lib/consent/types";

/** 5-5b 줄 3개의 켜짐 */
export type Consents = { goalSave: boolean; body: boolean; ads: boolean };
export type ConsentKey = keyof Consents;

export const CONSENT_ITEM: Record<ConsentKey, OptionalConsentItemCode> = {
  goalSave: "GOAL_ACCOUNT",
  body: "BODY_PROFILE",
  ads: "MARKETING",
};

/** 내 동의(`GET /me/consents`, 항목 6개) → 5-5b 줄. 기록이 없는 항목은 꺼짐으로 본다 */
export function toConsents(items: ConsentState[]): Consents {
  const agreed = (key: ConsentKey) =>
    items.some((s) => s.item === CONSENT_ITEM[key] && s.agreed);
  return {
    goalSave: agreed("goalSave"),
    body: agreed("body"),
    ads: agreed("ads"),
  };
}

/**
 * 저장 중인 값(`useChangeConsent`의 `variables`)을 서버 값 위에 얹는다. 캐시를 고치지 않아 실패하면 저장 중이 풀리며
 * 서버 값으로 돌아간다. 서버 값을 아직 못 받았으면 null
 */
export function withPending(
  server: Consents | null,
  pending: { item: OptionalConsentItemCode; agreed: boolean } | undefined,
): Consents | null {
  if (!server || !pending) return server;
  const key = pendingKey(pending);
  return key ? { ...server, [key]: pending.agreed } : server;
}

/** 저장 중인 줄 */
export function pendingKey(
  pending: { item: OptionalConsentItemCode } | undefined,
): ConsentKey | undefined {
  return (Object.keys(CONSENT_ITEM) as ConsentKey[]).find(
    (key) => CONSENT_ITEM[key] === pending?.item,
  );
}
