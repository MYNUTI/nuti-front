import { redirect } from "next/navigation";

import { LABEL_OPEN } from "@/lib/label-open";

import { passThrough } from "./pass-through";

/**
 * 영양성분표 찍기를 열기 전에는 3-7 · 3-7x · 3-8 · 3-9 주소를 3-6 제품 요청하기로 보낸다. 바코드만 이어 넘긴다 —
 * 3-6은 `name`을 검색 0건의 검색어로도 실어, 여기서 넘기면 어디서 왔는지가 틀린다
 */
export function leaveClosedLabel(
  searchParams: Parameters<typeof passThrough>[0],
) {
  if (LABEL_OPEN) return;
  const { gtin } = passThrough(searchParams);
  redirect(`/contribute/request${gtin ? `?gtin=${gtin}` : ""}`);
}
