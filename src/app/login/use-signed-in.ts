"use client";

import { useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";

import { signedInSnapshot, type SignedInResult } from "@/lib/auth/progress";

const subscribe = () => () => {};

/**
 * 콜백 · 5-6이 이 탭에 둔 로그인 결과. 결과는 브라우저에만 있어 서버 렌더에서는 null이다.
 * `ready(result)`가 false면(주소로 바로 옴 · 탭을 새로 엶 · 가입하지 않음) 5-1 마이로 보낸다
 */
export function useSignedInOrLeave(
  ready: (result: SignedInResult) => boolean,
): SignedInResult | null {
  const router = useRouter();
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const result = useSyncExternalStore(subscribe, signedInSnapshot, () => null);
  const ok = result !== null && ready(result);

  useEffect(() => {
    if (hydrated && !ok) router.replace("/my");
  }, [hydrated, ok, router]);

  return ok ? result : null;
}
