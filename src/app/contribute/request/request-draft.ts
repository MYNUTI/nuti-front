/*
 * 3-6 제품 요청하기에서 보내지 못한 내용(CTRB_007 「기기에 저장 — 보내기 실패 때 적은 내용」). 화면을 떠났다 다시 열어도 이어
 * 보낼 수 있게 브라우저에 마지막 하나만 둔다. 저장이 막혔으면 화면에 있는 동안만 남는다.
 */
import { isRejectedByServer } from "@/lib/api/errors";
import type { Gtin } from "@/lib/scan/types";

const KEY = "nuti_request_draft_v1";

/** 어디서 왔는지. 스캔 3-6이면 바코드, 검색 0건이면 검색어, 홈 · 기록이면 둘 다 없다 */
type Origin = { gtin: Gtin | null; originKeyword: string | null };
type RequestDraft = { name: string; brand: string } & Origin;

export function writeRequestDraft(draft: RequestDraft) {
  try {
    localStorage.setItem(KEY, JSON.stringify(draft));
  } catch {
    // 저장이 막혔으면 화면에 있는 동안만 남는다
  }
}

/**
 * 이번에 연 화면에 채울 내용. 다른 바코드 · 검색어로 열었으면 다른 제품이라 채우지 않는다. 홈 · 기록에서 열었으면 채우되
 * 바코드 · 검색어는 넘기지 않는다(고쳐서 다른 제품을 적어도 그 바코드에 붙지 않게)
 */
export function readRequestDraft(
  origin: Origin,
): { name: string; brand: string } | null {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (typeof value !== "object" || value === null) return null;
    const { name, brand, gtin, originKeyword } = value as Record<
      string,
      unknown
    >;
    if (typeof name !== "string" || typeof brand !== "string") return null;
    const plain = origin.gtin === null && origin.originKeyword === null;
    if (
      !plain &&
      (gtin !== origin.gtin || originKeyword !== origin.originKeyword)
    )
      return null;
    return { name, brand };
  } catch {
    return null;
  }
}

export function clearRequestDraft() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // 지울 것도 못 남겼다
  }
}

/** 보냈으면 지운다. 다른 바코드 · 검색어로 남긴 것은 이 화면에 채워지지 않았으므로 둔다 */
export function clearSentDraft(origin: Origin) {
  if (readRequestDraft(origin)) clearRequestDraft();
}

/** 보내지 못했으면 남긴다. 서버가 거절한 것(4xx)은 다시 보내도 같아 보낸 것처럼 지운다 */
export function keepFailedDraft(error: unknown, draft: RequestDraft) {
  if (isRejectedByServer(error)) clearSentDraft(draft);
  else writeRequestDraft(draft);
}
