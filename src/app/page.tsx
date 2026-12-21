import { redirect } from "next/navigation";

import { readServerDeviceGoal } from "@/lib/goal/device.server";

/*
 * 0-1 스플래시는 앱 안에 두지 않고 설치한 PWA의 운영체제 스플래시로 대신한다(UI 플랜 결정 기록).
 * 소셜 로그인이 끝나면 백엔드가 이 루트로 `?code&state&provider`(취소 · 실패면 `code` 대신 `error`)를 붙여 보낸다
 * (`app.frontend-url`). 그때는 로그인 처리로 넘긴다.
 * 그 밖에는 앱 시작(PWA `start_url`) · 주소 직접 입력의 입구다. 0-4 서비스 소개는 목표가 없을 때만 보이고(【최종】 메모
 * 「언제」), 목표를 고른 기기는 2-1 홈으로 보낸다. 목표는 1-5 · 5-2에서 고를 때 쿠키에 저장된다
 */
export default async function Page({ searchParams }: PageProps<"/">) {
  const { code, state, provider, error } = await searchParams;
  if (
    typeof provider === "string" &&
    (typeof code === "string" || typeof error === "string")
  ) {
    const callback = new URLSearchParams({ provider });
    if (typeof code === "string") callback.set("code", code);
    if (typeof state === "string") callback.set("state", state);
    redirect(`/login/callback?${callback}`);
  }
  redirect((await readServerDeviceGoal()) ? "/home" : "/intro");
}
