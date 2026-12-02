"use client";

import { ProductError } from "@/app/product/[id]/product-error";

// 상세 조회가 실패했을 때. 3-2와 같은 「불러오지 못했어요」 화면
export default function Error({
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return <ProductError onRetry={retry} />;
}
