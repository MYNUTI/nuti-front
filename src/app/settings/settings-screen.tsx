"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { clearRequestDraft } from "@/app/contribute/request/request-draft";
import { clearRecent } from "@/app/search/recent-store";
import { BackButton } from "@/components/common/back-button";
import { ListRow } from "@/components/common/list-row";
import { ConfirmSheet } from "@/components/common/sheet";
import { TopBar, TopBarButton } from "@/components/common/top-bar";
import { clearCompare } from "@/components/compare/compare-store";
import { DeviceDeleteRow } from "@/components/device-delete/device-delete-sheet";
import { IconSearch } from "@/components/icons";
import { ApiError } from "@/lib/api/errors";
import { useLogout } from "@/lib/auth/queries";
import { useIsLoggedIn } from "@/lib/auth/session";
import { clearPickFor } from "@/lib/scan/pick";

function Band() {
  return <div aria-hidden className="h-2 bg-bg-band" />;
}

function Divider() {
  return <div aria-hidden className="mx-5 h-px bg-line-default" />;
}

/** 구역 머리. 첫 구역(개인정보)만 위 16 · 아래 4, 나머지는 위 12(【최종】) */
function SectionTitle({
  first = false,
  children,
}: {
  first?: boolean;
  children: React.ReactNode;
}) {
  return (
    <h2
      className={
        first
          ? "px-5 pt-4 pb-1 text-body1-bold text-text-strong"
          : "px-5 pt-3 text-body1-bold text-text-strong"
      }
    >
      {children}
    </h2>
  );
}

export function SettingsScreen({
  previewLoggedIn,
  version,
  deviceDelete,
}: {
  /** 미리 보기 `?state=login` */
  previewLoggedIn: boolean;
  version: string;
  deviceDelete: { initialOpen: boolean; email: string };
}) {
  const router = useRouter();
  const signedIn = useIsLoggedIn();
  const loggedIn = signedIn || previewLoggedIn;
  const [logoutOpen, setLogoutOpen] = useState(false);
  const logout = useLogout();

  /*
   * 서버에서 로그아웃하고(토큰 · 익명 ID 정리는 `useLogout`) 확인 시트 문구대로 이 기기의 비교함과 최근 검색어를
   * 지운다. 보내지 못한 제품 요청도 검색한 말이 들어 있어 함께 지운다.
   * 이 탭에서 제품을 고르던 바코드도 지운다 — 남으면 로그아웃한 뒤 연 제품이 그 바코드에 이어질 수 있다. 몸 정보는 기기에 저장하지 않아(계정에만, 2026-12-13 결정) 지울 것이 없다.
   * 401은 서버가 이미 로그인으로 보지 않는 것이라 이 기기만 정리하고 로그아웃으로 친다. 그 밖의 실패는 로그인 상태로
   * 남고 공통 알림 띠 「인터넷 연결을 확인하고…」가 뜬다(다시 누르면 된다).
   * mutate 콜백은 끝나기 전에 화면을 떠나면 불리지 않아 이 기기 값은 요청 Promise로 받아 떠나도 지운다.
   * 이동은 콜백에 두어 이 화면에 남아 있을 때만 한다.
   * replace: 뒤로 가기로 로그인 후 설정에 돌아오지 않게 한다(계정 삭제와 같음)
   */
  function confirmLogout() {
    if (logout.isPending) return;
    const clearDevice = () => {
      clearCompare();
      clearRecent();
      clearRequestDraft();
      clearPickFor();
    };
    const leave = () => router.replace("/my");
    // 미리보기(`?state=login`)는 토큰이 없어 보내면 401 → 익명 ID까지 바뀐다. 화면 이동만 한다
    if (!signedIn) {
      leave();
      return;
    }
    logout
      .mutateAsync(undefined, {
        onSuccess: leave,
        onError: (error) => {
          if (error instanceof ApiError && error.status === 401) leave();
        },
      })
      .then(clearDevice)
      .catch((error: unknown) => {
        if (error instanceof ApiError && error.status === 401) clearDevice();
      });
  }

  return (
    <div className="flex min-h-dvh flex-col bg-bg-page pt-safe pb-safe">
      <TopBar
        title="설정"
        left={<BackButton fallbackHref="/my" />}
        right={
          <TopBarButton asChild aria-label="검색">
            <Link href="/search">
              <IconSearch />
            </Link>
          </TopBarButton>
        }
      />
      <main className="flex flex-col">
        <section className="pb-2">
          <SectionTitle first>개인정보</SectionTitle>
          <ListRow
            title="동의 관리"
            description={
              loggedIn
                ? "몸 정보 저장, 광고성 정보 수신"
                : // 로그인 전에는 받은 동의가 없다(【최종】 메모)
                  "로그인하면 동의를 바꿀 수 있어요"
            }
            // 미리보기(토큰 없음)만 주소로 로그인 후를 넘긴다. 실제 로그인은 5-5b가 토큰으로 안다
            href={
              previewLoggedIn && !signedIn
                ? "/settings/consent?state=login"
                : "/settings/consent"
            }
          />
          {!loggedIn && (
            <>
              <Divider />
              <DeviceDeleteRow title="이 기기 기록 지우기" {...deviceDelete} />
            </>
          )}
        </section>

        <Band />
        <section>
          <SectionTitle>약관과 처리방침</SectionTitle>
          <ListRow title="이용약관" href="/terms" />
          <Divider />
          <ListRow title="개인정보 처리방침" href="/privacy" />
        </section>

        <Band />
        <section>
          <SectionTitle>앱 정보</SectionTitle>
          <ListRow title="버전" value={version} />
        </section>

        {loggedIn && (
          <>
            <Band />
            <section>
              <SectionTitle>계정</SectionTitle>
              <ListRow title="로그아웃" onClick={() => setLogoutOpen(true)} />
              <Divider />
              <ListRow
                title="계정 삭제"
                href={
                  previewLoggedIn && !signedIn
                    ? "/settings/delete-account?state=login"
                    : "/settings/delete-account"
                }
              />
            </section>
          </>
        )}
      </main>

      <ConfirmSheet
        open={logoutOpen}
        onOpenChange={setLogoutOpen}
        dismissible
        danger
        title="로그아웃할까요?"
        description={
          "기록은 계정에 남아 다시 로그인하면 볼 수 있어요.\n이 기기의 비교함과 최근 검색어는 지워져요."
        }
        cancelLabel="그대로 두기"
        confirmLabel="로그아웃"
        onConfirm={confirmLogout}
      />
    </div>
  );
}
