"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef } from "react";

import { BackButton } from "@/components/common/back-button";
import { ErrorState } from "@/components/common/empty-state";
import { TopBar, TopBarButton } from "@/components/common/top-bar";
import { IconSearch } from "@/components/icons";

const TITLE = "제품 정보를 불러오지 못했어요";

/*
 * 3-4 더 맞는 제품(전체 · 골라 비교)을 불러오지 못했을 때. 기능명세 COMP_001: 공통 「불러오지 못했을 때」 + [다시 시도].
 * 3-2의 실패 화면((result)/error.tsx)은 형제 경로라 여기까지 오지 않아 따로 둔다
 */
export default function Error({
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  const { id } = useParams<{ id: string }>();
  const mainRef = useRef<HTMLElement>(null);

  // 화면이 통째로 바뀌어 본문으로 포커스를 옮겨 제목을 읽게 한다(3-2 실패 화면과 같다)
  useEffect(() => {
    mainRef.current?.focus();
  }, []);

  return (
    <div className="flex min-h-dvh flex-col bg-bg-page pt-safe">
      <TopBar
        title="더 맞는 제품"
        left={<BackButton fallbackHref={`/product/${id}`} />}
        right={
          <TopBarButton asChild aria-label="검색">
            <Link href="/search">
              <IconSearch />
            </Link>
          </TopBarButton>
        }
      />
      <main
        ref={mainRef}
        tabIndex={-1}
        aria-label={TITLE}
        className="pt-40 outline-none"
      >
        <ErrorState title={TITLE} onRetry={retry} />
      </main>
    </div>
  );
}
