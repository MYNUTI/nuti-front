"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useSyncExternalStore } from "react";

import { Notice } from "@/components/common/notice";

/*
 * 인터넷 연결이 끊기면 화면 위에 띄우는 안내(기능명세 SRCH_006 「인터넷 연결 없음」 — 앱 전체 공통으로 둔다, 2026-12-14 결정).
 * 다시 연결되면 내리고, 끊긴 사이 실패한 조회(지금 화면에 쓰이는 것)만 다시 부른다. 앱 설정은 재연결 때 다시 부르기를
 * 꺼 두었다(`query-client.ts`의 `refetchOnReconnect: false` — 조회수 같은 부수 효과가 반복되지 않게). 실패한 조회는 서버에
 * 남은 것이 없어 다시 불러도 겹치지 않는다. 연결이 멈춰 기다리던 조회는 TanStack Query가 스스로 이어 간다.
 * 서버에서 그린 부분은 다시 그리지 않는다.
 * 그린 화면이 없어 안내 상자(`Notice`)를 화면 맨 위(상태 막대 아래)에 겹쳐 둔다. 모양은 디자이너 확인(UI 플랜 남은 질문 91)
 */
function subscribe(onChange: () => void) {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}

export function OfflineBanner() {
  const queryClient = useQueryClient();
  // 서버 렌더 · 하이드레이션 중에는 연결된 것으로 둔다
  const offline = useSyncExternalStore(
    subscribe,
    () => !navigator.onLine,
    () => false,
  );

  useEffect(() => {
    const refetchFailed = () =>
      void queryClient.refetchQueries({
        type: "active",
        predicate: (query) => query.state.status === "error",
      });
    window.addEventListener("online", refetchFailed);
    return () => window.removeEventListener("online", refetchFailed);
  }, [queryClient]);

  // 라이브 영역은 늘 두고 안쪽만 바꾼다(새로 붙은 영역의 첫 내용은 화면 읽기 프로그램이 읽지 않을 수 있다 — Toast와 같음).
  // 비어 있을 때 위를 가리지 않게 바깥은 누를 수 없게 두고, 안전 영역 여백도 안쪽에 둔다
  return (
    <div role="status" className="pointer-events-none fixed-app top-0 z-50">
      {offline && (
        <div className="pointer-events-auto pt-safe">
          <Notice className="shadow-sm">
            인터넷에 연결되지 않았어요. 연결되면 다시 불러와요.
          </Notice>
        </div>
      )}
    </div>
  );
}
