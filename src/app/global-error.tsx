"use client";

import "./globals.css";

import { pretendard } from "./font";
import { UnexpectedError } from "./unexpected-error";

/*
 * 루트 레이아웃(공통 알림 · 연결 끊김 띠 등 `Providers` 포함)에서 난 오류. 레이아웃 대신 그려져 html · body · 글꼴 ·
 * 전역 스타일을 직접 둔다
 */
export default function GlobalError({
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <html lang="ko" className={`${pretendard.variable} h-full`}>
      <body className="min-h-dvh">
        <title>마이뉴티</title>
        <div className="mx-auto flex min-h-dvh w-full max-w-app flex-col bg-background">
          <UnexpectedError onRetry={retry} />
        </div>
      </body>
    </html>
  );
}
