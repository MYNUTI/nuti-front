"use client";

import { useSyncExternalStore } from "react";

import { readPickFor } from "@/lib/scan/pick";

const noSubscribe = () => () => {};

/**
 * 「이 제품인가요?」의 「아니에요 · 직접 찾기」 · 3-6 시트의 「이름으로 찾기」로 이 탭에서 고르는 중인지. 고르는 중이면 검색 결과 · 자동완성의 제품 링크에
 * 「검색에서 고름」 표식을 붙인다(`lib/scan/pick.ts`). 서버 렌더는 저장소를 못 읽어 false로 그리고 브라우저에서 다시 읽는다
 */
export function usePicking() {
  return useSyncExternalStore(
    noSubscribe,
    () => readPickFor() !== null,
    () => false,
  );
}
