"use client";

import { useEffect } from "react";

import { Toast } from "@/components/common/toast";

/*
 * 계정 삭제 뒤 한 번만 띄우고 주소에서 `state`를 뺀다(새로 고치거나 뒤로 와도 다시 뜨지 않게, 기록 탭 「요청 보냄」과 같다).
 * 서버를 다시 그리면 이 알림도 사라져 라우터가 아니라 주소만 바꾼다
 */
export function DeletedToast() {
  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.delete("state");
    window.history.replaceState(window.history.state, "", url);
  }, []);
  return <Toast message="계정을 삭제했어요" />;
}
