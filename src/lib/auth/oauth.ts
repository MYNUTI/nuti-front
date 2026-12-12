import type { LoginProvider } from "@/lib/auth/types";

/** 5-6a에 있는 소셜 로그인(애플은 v3 로그인 화면에 없다) */
export type OAuthProvider = Extract<
  LoginProvider,
  "KAKAO" | "NAVER" | "GOOGLE"
>;

/**
 * 소셜이 인가 코드를 돌려보내는 백엔드 콜백. 백엔드는 이 코드를 그대로 `{app.frontend-url}?code&provider`로 넘긴다
 * (`AuthController`, 운영은 `https://nutriuniv.co.kr` — 2026-12-12 콜백 응답으로 확인). 소셜 콘솔에 등록된 주소와
 * 1:1이라 바꿀 수 없다(백엔드 주석). 로컬 백엔드는 쓰지 않아 운영 주소로 고정한다
 */
const CALLBACK_BASE = "https://api.nutriuniv.co.kr/auth/oauth";

/** 소셜 앱 ID(공개 값). 이전 프론트(`nutri`)와 같은 앱이다 */
const CLIENT_ID: Record<OAuthProvider, string | undefined> = {
  KAKAO: process.env.NEXT_PUBLIC_KAKAO_CLIENT_ID,
  NAVER: process.env.NEXT_PUBLIC_NAVER_CLIENT_ID,
  GOOGLE: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID,
};

/**
 * 소셜 인가 주소. 앱 ID가 설정되지 않았으면 null이다. 네이버는 `state`가 필수라 무작위 값을 보내지만, 백엔드 콜백이
 * `state`를 프론트로 넘기지 않아 돌아올 때 확인하지는 못한다(API 플랜 「남은 질문」 OAuth `state`)
 */
export function authorizeUrl(
  provider: OAuthProvider,
  {
    clientId = CLIENT_ID[provider],
    state,
  }: { clientId?: string; state: string },
): string | null {
  if (!clientId) return null;
  const redirectUri = `${CALLBACK_BASE}/${provider.toLowerCase()}`;
  const base = {
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
  };
  switch (provider) {
    case "KAKAO":
      return `https://kauth.kakao.com/oauth/authorize?${new URLSearchParams(base)}`;
    case "NAVER":
      return `https://nid.naver.com/oauth2.0/authorize?${new URLSearchParams({ ...base, state })}`;
    case "GOOGLE":
      return `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({ ...base, scope: "email profile" })}`;
  }
}

/** 콜백 주소의 `provider` 값. 백엔드는 대문자(KAKAO · NAVER · GOOGLE)로 넘긴다 */
export function toOAuthProvider(value: unknown): OAuthProvider | null {
  return value === "KAKAO" || value === "NAVER" || value === "GOOGLE"
    ? value
    : null;
}
