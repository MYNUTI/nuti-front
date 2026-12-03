import { toKstIso } from "@/lib/api/kst";
import type { HistoryPage, HistoryPageDto } from "@/lib/history/types";
import { toProductCard } from "@/lib/product/mapper";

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
