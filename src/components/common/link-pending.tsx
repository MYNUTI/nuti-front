"use client";

import { useLinkStatus } from "next/link";
import { useEffect, useSyncExternalStore } from "react";

/*
 * 같은 화면에서 주소 값만 바뀌는 링크(기록 탭 등)를 누른 뒤 서버 응답을 기다리는 동안 「어느 링크로 가는 중인지」.
 * 이런 이동에는 Next가 `loading.tsx`를 보이지 않아(같은 화면이라) 응답까지 이전 탭이 그대로 남는다. 링크 안에
 * `LinkPendingMark`를 두면 그 링크가 기다리는 동안 id가 여기 남고, 화면은 `usePendingLinkId`로 탭 밑줄을 먼저 옮기고
 * 내용 자리에 「불러오는 중」을 보인다. 링크 하나의 상태(`useLinkStatus`)는 그 링크 안에서만 읽혀 밖으로 꺼낸다
 */

let pendingId: string | null = null;
const listeners = new Set<() => void>();

function setPendingId(id: string | null) {
  if (pendingId === id) return;
  pendingId = id;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** 링크 안에 둔다. 그 링크가 서버 응답을 기다리는 동안 `id`를 알린다 */
export function LinkPendingMark({ id }: { id: string }) {
  const { pending } = useLinkStatus();
  useEffect(() => {
    if (!pending) return;
    setPendingId(id);
    return () => {
      // 다른 링크를 연달아 눌렀으면 그 링크의 표시를 지우지 않는다
      if (pendingId === id) setPendingId(null);
    };
  }, [pending, id]);
  return null;
}

/** 지금 서버 응답을 기다리는 링크의 id. 없으면 null */
export function usePendingLinkId() {
  return useSyncExternalStore(
    subscribe,
    () => pendingId,
    () => null,
  );
}
