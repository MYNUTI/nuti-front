"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Toast } from "@/components/common/toast";
import { readIdentity } from "@/lib/api/identity";
import { setMutationErrorListener } from "@/lib/api/query-client";
import { onSessionExpired } from "@/lib/api/refresh";

type Notice = { id: number; message: string; login: boolean };

// 갱신 거절(401)이 같은 이동의 proxy 응답 Set-Cookie보다 먼저 와 곧 로그인이 되살아날 수 있다(`refresh.ts`).
// 쿠키가 되살아나도 알림이 없어, 잠시 뒤 토큰을 직접 다시 읽고 그때도 로그아웃이면 띄운다
const EXPIRED_RECHECK_MS = 1_000;

/*
 * 공통 알림 띠. 화면이 따로 보이지 않는 변경 실패(즐겨찾기 등, `setMutationErrorListener`)와 자동 로그아웃
 * (`onSessionExpired`, 상태표 41 「다시 로그인해 주세요」 → 5-6a)을 알린다. 자리는 알림 띠 기본 자리(하단 탭 위)라
 * 아래 고정 줄이 높은 화면(3-2 비교함 바)에서는 겹칠 수 있다(API 플랜 「남은 질문」).
 * 실패 문장 · 알리지 않는 실패는 `lib/api/query-client.ts`의 `mutationNotice`가 정한다.
 */
export function CommonNotice() {
  const router = useRouter();
  const [notice, setNotice] = useState<Notice | null>(null);

  useEffect(() => {
    const show = (message: string, login: boolean) =>
      setNotice((prev) => ({ id: (prev?.id ?? 0) + 1, message, login }));
    const offError = setMutationErrorListener((message) =>
      show(message, false),
    );
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const offExpired = onSessionExpired(() => {
      const timer = setTimeout(() => {
        timers.delete(timer);
        if (readIdentity().refreshToken === null)
          show("다시 로그인해 주세요", true);
      }, EXPIRED_RECHECK_MS);
      timers.add(timer);
    });
    return () => {
      offError();
      offExpired();
      timers.forEach(clearTimeout);
    };
  }, []);

  if (!notice) return null;
  return (
    <Toast
      key={notice.id}
      message={notice.message}
      action={
        notice.login
          ? {
              label: "로그인",
              // 이 알림은 화면을 옮겨도 남아 있어, 지우지 않으면 버튼에 포커스가 남은 동안 5-6a에서도 떠 있다
              onClick: () => {
                setNotice(null);
                router.push("/login");
              },
            }
          : undefined
      }
    />
  );
}
