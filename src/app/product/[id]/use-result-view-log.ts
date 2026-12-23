"use client";

import { useCallback, useEffect, useRef } from "react";

import { watchDwell } from "@/lib/logging/dwell";
import { isLoggingEnabled, logEvent } from "@/lib/logging/track";
import type { GradeLetter } from "@/lib/product/types";

/**
 * 3-2 결과 화면을 본 이벤트 `result_view`(LOG_002). 화면이 가려지거나 떠날 때마다 그때까지 보인 시간의 합을 보낸다.
 * `view_id`는 화면을 열 때마다 새로 만든다 — 서버 렌더의 표식(`ProductViewLog`)은 뒤로 · 앞으로 돌아온 화면에서도 같아
 * 쓸 수 없다. 「다른 목표로 보기」는 같은 화면이라 이어서 센다.
 * 돌려준 함수는 영양성분을 펼쳤을 때 부른다(접어도 펼친 적이 있으면 `detail_expanded`)
 */
export function useResultViewLog({
  productId,
  grade,
  enabled,
}: {
  productId: string;
  /** 내 목표 기준 등급. 점수를 매기지 않는 종류면 null */
  grade: GradeLetter | null;
  /** 미리 보기 주소(`?state=`)는 확인용이라 보내지 않는다 */
  enabled: boolean;
}) {
  const expanded = useRef(false);
  useEffect(() => {
    // `crypto.randomUUID`는 http 개발 주소(폰으로 여는 내부 IP)에 없어, 로그를 끈 환경에서는 부르지 않는다
    if (!enabled || !isLoggingEnabled()) return;
    expanded.current = false;
    const viewId = crypto.randomUUID();
    return watchDwell((dwellMs) =>
      logEvent("result_view", {
        screen: "3-2",
        props: {
          product_id: Number(productId),
          view_id: viewId,
          grade,
          dwell_ms: dwellMs,
          detail_expanded: expanded.current,
          view_state: "full",
        },
      }),
    );
  }, [productId, grade, enabled]);
  return useCallback(() => {
    expanded.current = true;
  }, []);
}
