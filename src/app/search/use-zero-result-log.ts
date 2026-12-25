import { useEffect, useRef } from "react";

import { logEvent } from "@/lib/logging/track";
import type { ZeroResultAction } from "@/lib/logging/types";

import { isSearchPending } from "./search-log";

/**
 * 2-4b에서 고른 행동(`zero_result_next_action`). `search_zero_result`를 보낸 화면(`counted`)에서 처음 한 행동 하나만
 * 보낸다. 아무것도 고르지 않고 떠나면 `exit`이다.
 * 돌려준 함수는 누를 때 부른다. 명세에 값이 없는 행동(바코드 찍기 · 목표 바꾸기)은 null을 넘겨 `exit`으로도 세지 않는다.
 * 다른 말로 다시 찾아 이 화면이 떨어질 때도 `exit`을 보내지 않는다(떨어질 때의 정리는 새 결과 화면이 붙기 전에 돈다)
 */
export function useZeroResultLog(counted: boolean) {
  const settled = useRef(false);

  const act = (action: ZeroResultAction | null) => {
    if (settled.current) return;
    settled.current = true;
    if (counted && action)
      logEvent("zero_result_next_action", {
        screen: "2-4b",
        props: { action },
      });
  };

  useEffect(() => {
    if (!counted) return;
    const leave = () => {
      if (settled.current || isSearchPending()) return;
      settled.current = true;
      logEvent("zero_result_next_action", {
        screen: "2-4b",
        props: { action: "exit" },
      });
    };
    window.addEventListener("pagehide", leave);
    return () => {
      window.removeEventListener("pagehide", leave);
      leave();
    };
  }, [counted]);

  return act;
}
