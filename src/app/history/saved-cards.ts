import { toCardInput } from "@/app/to-card";
import type { ProductCardInput } from "@/components/common/product-card";
import type { Goal } from "@/lib/goal/types";
import type { SavedProductPage } from "@/lib/saved/types";

/**
 * 4-4 즐겨찾기 카드와 개수. 페이지 사이에 밀려 다시 온 제품은 처음 받은 카드만 두고(4-1과 같다), 해제를 보낸
 * 카드(`hidden`)는 서버 목록에서 빠지기 전에 먼저 뺀다. 개수는 서버 수에서 받아 둔 카드 중 뺀 만큼만 줄인다
 * (아직 받지 않은 페이지의 카드는 숨길 수 없다)
 */
export function toSavedCards(
  pages: readonly SavedProductPage[],
  hidden: ReadonlySet<string>,
  goal: Goal,
): { items: ProductCardInput[]; count: number } {
  const seen = new Set<string>();
  const loaded = pages
    .flatMap((page) => page.items)
    .filter(({ product }) => {
      if (seen.has(product.id)) return false;
      seen.add(product.id);
      return true;
    });
  const items = loaded
    .filter(({ product }) => !hidden.has(product.id))
    .map(({ product }) => toCardInput(product, goal));
  const total = pages[0]?.totalCount ?? 0;
  return {
    items,
    count: Math.max(0, total - (loaded.length - items.length)),
  };
}
