import type { HistoryPage, HistoryPageDto } from "@/lib/history/types";
import { toProductCard } from "@/lib/product/mapper";

/** 서버 시각은 타임존 없는 한국 시각 글자라 `+09:00`을 붙인다. 이미 붙어 있으면 그대로 둔다 */
export function toKstIso(at: string) {
  return /(?:Z|[+-]\d{2}:\d{2})$/i.test(at) ? at : `${at}+09:00`;
}

export function toHistoryPage(dto: HistoryPageDto): HistoryPage {
  return {
    items: dto.items.map(({ product, viewedAt }) => ({
      product: toProductCard(product),
      viewedAt: toKstIso(viewedAt),
    })),
    total: dto.total,
    hasNext: dto.hasNext,
  };
}
