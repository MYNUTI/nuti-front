import { redirect } from "next/navigation";

/*
 * 0-1 스플래시는 앱 안에 두지 않고 설치한 PWA의 운영체제 스플래시로 대신한다(UI 플랜 결정 기록).
 * 소셜 로그인이 끝나면 백엔드가 이 루트로 `?code&provider`를 붙여 보낸다(`app.frontend-url`). 그때는 로그인 처리로 넘긴다
 */
export default async function Page({ searchParams }: PageProps<"/">) {
  const { code, provider } = await searchParams;
  if (typeof code === "string" && typeof provider === "string")
    redirect(`/login/callback?${new URLSearchParams({ code, provider })}`);
  redirect("/intro");
}
