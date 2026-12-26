"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

import { toOAuthProvider } from "@/lib/auth/oauth";
import {
  savePendingSignup,
  saveSignedIn,
  takeLoginEntry,
  takeLoginIntent,
} from "@/lib/auth/progress";
import { logLoginComplete } from "@/lib/auth/auth-log";
import { useLogin } from "@/lib/auth/queries";

/*
 * 인가 코드를 로그인 API(`POST /auth/oauth`)로 바꾼다. 코드는 한 번만 쓸 수 있고 방문 기록 · 다른 사이트로 넘어가는
 * 주소에 남지 않게 읽자마자 주소에서 지운다(그래서 다시 그려져도 두 번 보내지 않는다).
 * - 이미 가입한 계정 → 토큰을 저장하고(기기 기록은 서버가 계정으로 옮긴다) 5-6b 연결 완료
 * - 처음 로그인한 계정 → 가입 토큰을 이 탭에 두고 5-6 가입 동의
 * - 코드가 없거나(소셜 화면에서 취소 · 실패하면 루트가 `code` 없이 넘긴다), 이 브라우저에서 시작한 로그인이 아니거나
 *   (`state`가 다름, `takeLoginIntent`), 실패 → 5-6a 「로그인하지 못했어요」(기능명세 5-6a 「로그인을 취소했거나 …」)
 * 그린 화면이 없어 처리하는 동안은 한 줄만 둔다(API 플랜 「남은 질문」)
 */
export function LoginCallback() {
  const router = useRouter();
  const login = useLogin();
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    const state = params.get("state");
    const provider = toOAuthProvider(params.get("provider"));
    window.history.replaceState(window.history.state, "", "/login/callback");
    // 표식은 취소로 돌아왔을 때도 지운다. 이 브라우저에서 시작하지 않은 로그인(남이 보낸 콜백 링크)은 코드를 보내지 않는다
    const intended = takeLoginIntent(provider, state);
    const entry = takeLoginEntry();
    if (!code || !provider || !state || !intended) {
      router.replace("/login?error=1");
      return;
    }
    // mutate의 화면 콜백은 붙인 화면이 떨어지면 불리지 않는다. 개발 모드(Strict Mode)는 처음에 화면을 한 번 뗐다
    // 붙여 그사이 끝난 결과를 놓치고 「로그인하는 중」에 멈춰, 요청 Promise로 결과를 받는다
    login
      .mutateAsync({ provider, code, state })
      .then((result) => {
        if (result.status === "SIGNUP_REQUIRED") {
          savePendingSignup({
            provider,
            signupToken: result.signupToken,
            profile: result.profile,
            receivedAt: Date.now(),
            entry,
          });
          router.replace("/login/agree");
        } else {
          logLoginComplete(result, { screen: "5-6a", provider, entry });
          saveSignedIn({ ...result, provider });
          router.replace("/login/done");
        }
      })
      .catch(() => router.replace("/login?error=1"));
  }, [login, router]);

  return (
    <main className="flex min-h-dvh items-center justify-center bg-bg-page">
      <p role="status" className="text-body2 text-text-sub">
        로그인하는 중
      </p>
    </main>
  );
}
