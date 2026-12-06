"use client";

import { useEffect, useRef } from "react";

import { logEvent } from "@/lib/logging/track";

/**
 * 결과 화면이 보인 시간을 잰다. 가려진 동안은 빼고, 가렸다 돌아와 본 시간은 더한다. `take`는 보낼 값이
 * 새로 생겼을 때만(앞서 보낸 뒤로 보인 시간이 늘었거나, 아직 한 번도 안 보냈을 때) 지금까지의 합을 준다
 */
export function createViewTimer(now: number, visible: boolean) {
  let shown = 0;
  let since: number | null = visible ? now : null;
  let sent: number | null = null;
  return {
    hide(at: number) {
      if (since !== null) shown += at - since;
      since = null;
    },
    show(at: number) {
      if (since === null) since = at;
    },
    /** 보낼 값(지금까지 보인 시간의 합, ms). 앞서 보낸 값과 같으면 null */
    take(at: number): number | null {
      const total = Math.round(shown + (since !== null ? at - since : 0));
      if (sent !== null && total <= sent) return null;
      sent = total;
      return total;
    },
  };
}

function newViewId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

/**
 * `result_view`(3-2 결과 화면을 봄)를 화면이 가려지거나 떠날 때마다 보낸다 — 다른 화면으로 옮기거나, 탭 · 앱이
 * 가려지거나, 창을 닫을 때. `dwell_ms`는 이 화면을 연 뒤 보인 시간의 합이고, 한 번 연 화면은 `view_id`가 같다.
 * 휴대폰은 앱을 가린 뒤 그대로 닫히는 일이 많아 가려질 때 먼저 보내고, 돌아와 더 보면 늘어난 합을 다시 보낸다.
 * 서버는 `view_id`마다 가장 큰 `dwell_ms` 하나만 쓰고 3초 미만을 거른다(기능명세서 SRCH_010 · LOG_002).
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
    const viewId = newViewId();
    // 가려진 채 열렸으면(뒤 탭) 보일 때부터 잰다
    const timer = createViewTimer(
      performance.now(),
      document.visibilityState === "visible",
    );
    const send = () => {
      const dwell = timer.take(performance.now());
      if (dwell === null) return;
      logEvent("result_view", {
        screen: "3-2",
        props: {
          ...propsRef.current,
          product_id: Number(productId),
          view_id: viewId,
          dwell_ms: dwell,
          view_state: "full",
        },
      });
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        timer.hide(performance.now());
        send();
      } else {
        timer.show(performance.now());
      }
    };
    const onPageHide = () => {
      timer.hide(performance.now());
      send();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onPageHide);
      timer.hide(performance.now());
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
