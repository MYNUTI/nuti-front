import { isValidGtinChecksum } from "@/lib/scan/gtin";
import type { Gtin } from "@/lib/scan/types";

/*
 * 「이 제품인가요?」(3-1)의 「아니에요 · 직접 찾기」나 점수 없는 제품 시트(3-6)의 「이름으로 찾기」를 누르면 2-3 검색으로 가고,
 * 검색에서 고른 제품의 결과 화면에서 그 바코드에 고른 제품을 서버에 알리고 같은 알림을 띄운다(【최종】 3-1(이 제품인가요?) 메모 「이럴 땐」 · SCAN_008).
 *
 * 고를 바코드는 주소가 아니라 이 탭의 `sessionStorage`에 둔다. 주소에 두면 그 주소를 공유받거나 만들어 낸 링크를 연 사람의
 * 기기 이름으로 고르기가 쌓이고, 서로 다른 두 사람이 고르면 서버가 바코드를 그 제품에 바로 이어 데이터가 오염된다(2026-12-19 리뷰).
 * 검색 결과 · 자동완성의 제품 링크에는 바코드 없이 「검색에서 고름」 표식(`?via=pick`)만 붙인다. 3-2는 표식과 이 탭의 바코드가
 * 둘 다 있을 때만 알리고, 둘 다 지운다(공유된 주소에는 바코드가 없어 아무 일도 없다).
 * 그 뒤 검색을 떠나 다른 길로 제품을 열면 표식이 없어 알리지 않고, 오래된 값은 30분 뒤 버린다.
 * 「맞아요」는 고른 뒤 3-2를 `?picked=1`로 열어 알림만 띄운다(서버 동작 없음)
 */
export const PICKED_PARAM = "picked";
export const PICK_VIA_PARAM = "via";
export const PICK_VIA_VALUE = "pick";

/** 서버 `BarcodePickService.THANKS`와 같은 문장(【최종】 3-2(바코드를 이 제품으로 이었을 때)) */
export const PICK_THANKS = "알려 줘서 고마워요. 확인되면 다음부터 바로 나와요.";

const STORAGE_KEY = "nuti_pick_for";
const PICK_TTL_MS = 30 * 60 * 1000;

/** 「아니에요 · 직접 찾기」 · 3-6 시트의 「이름으로 찾기」를 누른 순간 부른다. 저장이 막힌 브라우저는 고르기를 이어 가지 않는다 */
export function rememberPickFor(gtin: Gtin, now = Date.now()) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ gtin, at: now }));
  } catch {
    // 위 설명 참고
  }
}

/** 이 탭에서 고르는 중인 바코드. 없거나 30분이 지났거나 값이 이상하면 null */
export function readPickFor(now = Date.now()): Gtin | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const value: unknown = JSON.parse(raw);
    if (
      typeof value !== "object" ||
      value === null ||
      !("gtin" in value) ||
      !("at" in value)
    )
      return null;
    const { gtin, at } = value as { gtin: unknown; at: unknown };
    if (typeof gtin !== "string" || typeof at !== "number") return null;
    if (now - at > PICK_TTL_MS) return null;
    return /^\d{14}$/.test(gtin) && isValidGtinChecksum(gtin) ? gtin : null;
  } catch {
    return null;
  }
}

export function clearPickFor() {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // 위 설명 참고
  }
}

/** 고르는 중이면 제품 링크에 「검색에서 고름」 표식을 붙인다(바코드는 싣지 않는다) */
export function withPickMark(href: string, picking: boolean): string {
  if (!picking) return href;
  const [path, query = ""] = href.split("?");
  const params = new URLSearchParams(query);
  params.set(PICK_VIA_PARAM, PICK_VIA_VALUE);
  return `${path}?${params}`;
}
