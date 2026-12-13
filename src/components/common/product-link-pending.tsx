"use client";

import { useLinkStatus } from "next/link";
import { createPortal } from "react-dom";

import { ProductLoading } from "@/app/product/[id]/product-loading";

/*
 * 제품 링크를 누른 뒤 서버 응답을 기다리는 동안 3-2 뼈대를 화면 위에 덮는다. 제품 링크는 미리 불러오기를 꺼(조회수)
 * 3-2의 `loading.tsx`를 미리 받지 못해, 그대로 두면 응답이 올 때까지 이전 화면에 머문다. 응답이 오면 3-2의
 * `loading.tsx`(같은 뼈대)로 이어진다. 링크 안의 `<a>`에 넣지 않으려고 body로 꺼낸다
 */
export function ProductLinkPending() {
  const { pending } = useLinkStatus();
  if (!pending) return null;
  return createPortal(
    // 포털은 React 트리에서 바깥 링크 안이라, 덮개를 누르면 클릭이 바깥 링크로 올라가 같은 제품을 다시 요청한다
    // (조회수 · 최근 본 기록이 한 번 더 남는다)
    <div
      className="fixed-app inset-y-0 z-50 overflow-hidden"
      onClick={(event) => event.stopPropagation()}
    >
      <ProductLoading />
    </div>,
    document.body,
  );
}
