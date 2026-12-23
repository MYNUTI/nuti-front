"use client";

import { useEffect, useRef } from "react";

import { Button } from "@/components/common/button";
import { EmptyState } from "@/components/common/empty-state";

const TITLE = "화면을 불러오지 못했어요";

/*
 * 따로 받는 오류 화면이 없는 곳에서 예상 밖 오류가 났을 때(`error.tsx` · `global-error.tsx`). 그림이 없어 공통
 * 「불러오지 못했을 때」의 문장 · 모양을 따르고, 어느 화면에서든 뜰 수 있어 404 화면처럼 「홈으로」를 함께 둔다(설치한
 * PWA에는 브라우저 뒤로 가기가 없다). 디자이너 확인(UI 플랜 남은 질문 115)
 */
export function UnexpectedError({ onRetry }: { onRetry: () => void }) {
  const mainRef = useRef<HTMLElement>(null);

  // 화면이 통째로 바뀌어 본문으로 포커스를 옮겨 제목을 읽게 한다(3-2 실패 화면과 같다)
  useEffect(() => {
    mainRef.current?.focus();
  }, []);

  return (
    <main
      ref={mainRef}
      tabIndex={-1}
      aria-label={TITLE}
      className="flex flex-1 flex-col justify-center bg-bg-page pt-safe pb-safe outline-none"
    >
      <EmptyState
        title={TITLE}
        description="인터넷 연결을 확인하고 다시 시도해 주세요."
        actions={
          <>
            <Button size="M" onClick={onRetry}>
              다시 시도
            </Button>
            <Button kind="tertiary" size="M" asChild>
              {/* 앱 안 이동(`Link`)은 루트 레이아웃을 다시 받지 않아 global-error가 남을 수 있어 페이지를 새로 연다 */}
              <a href="/home">홈으로</a>
            </Button>
          </>
        }
      />
    </main>
  );
}
