"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { ReactNode, useEffect } from "react";
import { CommonNotice } from "@/components/common/common-notice";
import { OfflineBanner } from "@/components/common/offline-banner";
import { getQueryClient } from "@/lib/api/query-client";
import { connectSession } from "@/lib/auth/session";
import { retryAccountGoal } from "@/lib/goal/queries";

export default function Providers({ children }: { children: ReactNode }) {
  const queryClient = getQueryClient();

  // 세션 만료와 다른 탭의 로그인·로그아웃에 맞춰 사용자 캐시를 다시 부르거나 비운다
  useEffect(() => connectSession(queryClient), [queryClient]);
  // 앱을 열 때 「계정 저장 대기」가 남아 있으면 기기 목표를 계정에 다시 저장한다(ACCT_002)
  useEffect(() => {
    retryAccountGoal(queryClient).catch(() => undefined);
  }, [queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <CommonNotice />
      <OfflineBanner />
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}
