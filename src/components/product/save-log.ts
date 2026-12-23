import { logEvent } from "@/lib/logging/track";
import type { GradeLetter } from "@/lib/product/types";

/** ♡ 저장 · 풀기 이벤트 `product_save`(LOG_002). 서버가 받은 뒤에 부른다. 되돌리기도 저장이다 */
export function logProductSave(
  screen: string,
  productId: string,
  {
    grade,
    category,
    removed = false,
  }: {
    /** 내 목표 기준 등급 */
    grade: GradeLetter | null;
    category?: string;
    removed?: boolean;
  },
) {
  logEvent("product_save", {
    screen,
    props: {
      product_id: Number(productId),
      from_screen: screen,
      grade,
      category,
      removed,
    },
  });
}
