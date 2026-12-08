"use client";

import { useEffect } from "react";

import { logProductView } from "@/lib/logging/track";

// 이 탭에서 이미 보낸 조회(서버가 상세를 조회한 한 번마다 하나)
const sent = new Set<string>();

/**
 * 상세 조회 로그(`POST /logging/view`, 「유효 방문」 집계)를 서버가 상세를 조회한 한 번에 한 번만 보낸다.
 * `viewId`는 서버 렌더가 만든 값이라 뒤로 · 앞으로(라우터 캐시의 같은 렌더) · 「다른 목표로 보기」 전환에서는 같아
 * 다시 보내지 않고, 새로 고치거나 다시 들어오면 서버가 상세를 다시 조회해 새 값이다(조회수와 같은 규칙)
 */
export function ProductViewLog({
  productId,
  viewId,
}: {
  productId: string;
  viewId: string;
}) {
  useEffect(() => {
    if (sent.has(viewId)) return;
    sent.add(viewId);
    logProductView(productId);
  }, [productId, viewId]);
  return null;
}
