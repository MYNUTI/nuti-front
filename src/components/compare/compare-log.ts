import { logEvent } from "@/lib/logging/track";

import {
  addToCompare,
  readCompare,
  replaceInCompare,
  type CompareItem,
} from "./compare-store";

/**
 * 비교함에 담거나 뺀 이벤트 `compare_add`(LOG_002). 사람이 담고 뺀 것만 보낸다 — 7일 만료 · 없어진 제품 · 로그아웃처럼
 * 저절로 빠진 것은 부르지 않는다. count는 담거나 뺀 뒤의 수
 */
export function logCompareAdd(
  screen: string,
  productId: string,
  { count, removed = false }: { count: number; removed?: boolean },
) {
  logEvent("compare_add", {
    screen,
    props: { product_id: Number(productId), n_products: count, removed },
  });
}

/**
 * 빼고 담기. 뺀 것 · 담은 것을 한 건씩 보낸다. 그 사이 이미 담겼거나 자리가 났으면(다른 탭) 그대로 담긴 것으로 본다.
 * 아무것도 못 담았으면 false
 */
export function replaceAndLog(
  screen: string,
  removeId: string,
  item: CompareItem,
): boolean {
  const replaced = replaceInCompare(removeId, item);
  const result = replaced ? "added" : addToCompare(item);
  const count = readCompare().length;
  if (replaced)
    logCompareAdd(screen, removeId, { count: count - 1, removed: true });
  if (result === "added") logCompareAdd(screen, item.id, { count });
  return result !== "full";
}
