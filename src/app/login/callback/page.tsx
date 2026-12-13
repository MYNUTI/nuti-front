import type { Metadata } from "next";

import { LoginCallback } from "./login-callback";

export const metadata: Metadata = { title: "로그인 중" };

/** 소셜 로그인 콜백. 루트가 `?code&provider`를 받아 이리로 넘긴다(`src/app/page.tsx`) */
export default function Page() {
  return <LoginCallback />;
}
