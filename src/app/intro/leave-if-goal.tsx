"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { readDeviceGoal } from "@/lib/goal/device";

/*
 * 0-4 · 0-4b · 1-5는 목표가 없을 때만 본다(【최종】 0-4 메모 「언제: 목표가 없을 때」). 기기에 목표가 있으면 2-1 홈으로
 * 바꿔 간다. 1-5에서 고른 뒤 뒤로 가기로 돌아오거나, 소개 페이지(`/about`) · 직접 주소로 들어온 경우다.
 * 뒤로 가기는 서버를 다시 거치지 않고 저장한 화면을 보여 서버가 아니라 브라우저에서 화면이 열릴 때 본다.
 * 열릴 때 한 번만 본다. 1-5 「이 목표로 시작」은 목표를 저장한 뒤 `/home?guide=1`로 가는데, 그때 다시 보면 가이드 표시가
 * 없는 `/home`으로 덮어써 가이드가 사라진다
 */
export function LeaveIfGoal() {
  const router = useRouter();
  useEffect(() => {
    if (readDeviceGoal()) router.replace("/home");
    // router는 바뀌지 않아 열릴 때 한 번만 돈다(위 주석)
  }, [router]);
  return null;
}
