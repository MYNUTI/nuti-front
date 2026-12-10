import type { LoginProvider as ApiLoginProvider } from "@/lib/auth/types";
import type { MeSummary } from "@/lib/me/types";

import type { LoginProvider, MyAccount } from "./_fixtures";

// 애플 로그인은 v3 로그인 화면(5-6a)에 없어 이 앱으로는 생기지 않는다. 보일 이름이 없어 계정 줄을 만들지 않는다
const PROVIDER: Record<ApiLoginProvider, LoginProvider | null> = {
  KAKAO: "kakao",
  NAVER: "naver",
  GOOGLE: "google",
  APPLE: null,
};

/** 마이 요약(`GET /me/summary`)의 로그인 정보 → 5-1 계정 줄. 로그인하지 않았으면 null */
export function toAccount(summary: MeSummary): MyAccount | null {
  if (!summary.profile) return null;
  const provider = PROVIDER[summary.profile.provider];
  return provider ? { nickname: summary.profile.nickname, provider } : null;
}
