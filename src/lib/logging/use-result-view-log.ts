"use client";

import { useEffect, useRef } from "react";

import { logEvent } from "@/lib/logging/track";

/**
 * `result_view`(3-2 결과 화면을 봄)를 화면을 떠나거나 가려질 때 한 번 보낸다 — 다른 화면으로 옮기거나, 탭 · 앱이
 * 가려지거나, 창을 닫을 때. `dwell_ms`는 화면이 보인 시간만 센다(가려진 채 열린 시간은 빼고). 서버가 인기순 · 추천순에서
 * 3초 미만을 거른다(기능명세서 SRCH_010 · LOG_002 — 거르는 것은 서버 몫이라 화면은 보인 시간을 그대로 싣는다).
 * 같은 화면에서 제품만 바뀌면(주소의 id) 앞 제품을 보내고 새로 잰다
 */
export function useResultViewLog(
  productId: string,
  props: Record<string, unknown>,
) {
  // 등급 같은 값이 바뀌어도 다시 보내지 않고, 보낼 때의 마지막 값을 싣는다
  const propsRef = useRef(props);
  useEffect(() => {
    propsRef.current = props;
  });

  useEffect(() => {
    let shown = 0;
    // 보이기 시작한 시각. 가려진 채 열렸으면(뒤 탭) 보일 때부터 잰다
    let since: number | null =
      document.visibilityState === "visible" ? performance.now() : null;
    let sent = false;
    const send = () => {
      if (sent) return;
      sent = true;
      if (since !== null) shown += performance.now() - since;
      logEvent("result_view", {
        screen: "3-2",
        props: {
          ...propsRef.current,
          product_id: Number(productId),
          dwell_ms: Math.round(shown),
          view_state: "full",
        },
      });
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") send();
      else if (since === null) since = performance.now();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", send);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", send);
      send();
    };
  }, [productId]);
}

/** 결과 화면 안에 두는 자리표시. 제품을 받은 뒤에만 그려 훅 순서를 흔들지 않는다 */
export function ResultViewLog({
  productId,
  grade,
  category,
}: {
  productId: string;
  grade: number | null;
  category: string | null;
}) {
  useResultViewLog(productId, { grade, category });
  return null;
}
