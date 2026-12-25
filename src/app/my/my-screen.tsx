"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Button } from "@/components/common/button";
import { ErrorState } from "@/components/common/empty-state";
import { ListRow } from "@/components/common/list-row";
import { Toast } from "@/components/common/toast";
import { TopBar, TopBarButton } from "@/components/common/top-bar";
import { IconChevronRight, IconSearch, IconSettings } from "@/components/icons";

import { logEvent } from "@/lib/logging/track";
import type { Goal, MyAccount, MyInfo } from "./_fixtures";
import { useIsLoggedIn } from "@/lib/auth/session";
import { useBodyProfile } from "@/lib/body/queries";
import { useMyConsents } from "@/lib/consent/queries";
import { useDeviceGoal } from "@/lib/goal/device";
import { useMeSettings, useMeSummary } from "@/lib/me/queries";

import { usePickGoal } from "./goal/use-pick-goal";
import { GOAL_LABEL, SCREEN_GOAL } from "./goals";
import { PROVIDER_LABEL } from "./providers";
import { toAccount } from "./to-account";
import { DELETE_REQUEST_EMAIL } from "@/app/privacy/_fixtures";

/** 들어올 때 띄울 알림 띠. body = 5-7b에서 맞춘 뒤, goal = 5-2에서 목표를 바꾼 뒤(previous로 되돌린다) */
export type MyNotice = { kind: "body" } | { kind: "goal"; previous: Goal };

type ToastState = {
  // 같은 알림을 다시 띄울 때 새로 마운트하려고 센다(Toast는 떠 있는 채로 문장만 바꾸면 다시 뜨지 않는다)
  id: number;
  message: React.ReactNode;
  action?: "undo" | "login";
};

function Band() {
  return <div aria-hidden className="h-2 bg-bg-band" />;
}

function Divider() {
  return <div aria-hidden className="mx-5 h-px bg-line-default" />;
}

export function MyScreen({
  info,
  notice,
}: {
  /** `account` · `bodyKcal`은 미리 보기(`?state=`) 값이다. 실제 계정은 로그인했을 때 마이 요약에서 읽는다 */
  info: MyInfo;
  notice: MyNotice | null;
}) {
  const router = useRouter();
  const loggedIn = useIsLoggedIn();
  // 마이 요약의 계정 정보는 로그인했을 때만 있어 그때만 부른다
  const summary = useMeSummary({ enabled: loggedIn });
  // 내 몸에 맞춘 칼로리 기준. 몸 정보는 동의한 계정만 부를 수 있어(아니면 403) 동의 상태를 먼저 본다
  const bodyConsented =
    useMyConsents({ enabled: loggedIn }).data?.some(
      (s) => s.item === "BODY_PROFILE" && s.agreed,
    ) ?? false;
  const body = useBodyProfile({ enabled: loggedIn && bodyConsented });
  const bodyKcal =
    info.bodyKcal ??
    (bodyConsented && body.data?.values ? body.data.kcalBand : null);
  const account =
    info.account ?? (summary.data ? toAccount(summary.data) : null);
  // 로그인 후 배치(알림 스위치 · 알림 문장). 미리 보기 계정이 있어도 로그인 후다
  const signedIn = loggedIn || info.account !== null;
  // 문의하기 주소는 서버 설정값(`supportUrl`)이다. 비어 있으면(운영 서버는 2026-12-08 기준 비어 있다) 【최종】 5-1 메모 ·
  // ACCT_003의 메일 앱 새 메일로 연다(받는 주소는 5-10b 보낼 곳과 같은 대표 메일 — 2026-12-14 대표 결정)
  const inquiryUrl =
    useMeSettings().data?.supportUrl || `mailto:${DELETE_REQUEST_EMAIL}`;
  // 뒤로 가기로 캐시된 5-1이 다시 보여도 지금 기기 목표를 보인다(서버 값은 그린 때의 쿠키)
  const deviceGoal = useDeviceGoal();
  const goal = deviceGoal ? SCREEN_GOAL[deviceGoal] : info.goal;
  const pickGoal = usePickGoal("5-1");
  // 5-7에서 저장하고 온 알림(`?notice=body`)은 한 번만 띄우고 주소에서 뺀다(새로 고치거나 뒤로 와도 다시 뜨지 않게)
  useEffect(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has("notice")) return;
    url.searchParams.delete("notice");
    window.history.replaceState(window.history.state, "", url);
  }, []);
  const [toast, setToast] = useState<ToastState | null>(() => {
    if (notice?.kind === "body")
      return { id: 0, message: "내 몸에 맞춰 점수를 다시 계산했어요" };
    if (notice?.kind === "goal")
      return {
        id: 0,
        message: `${GOAL_LABEL[info.goal]}로 바꿨어요`,
        action: "undo",
      };
    return null;
  });

  const toastAction =
    toast?.action === "undo" && notice?.kind === "goal"
      ? {
          label: "되돌리기",
          // 【최종】 메모: 옛 목표로 다시 저장하고 5-1 내 정보
          onClick: () => {
            pickGoal(notice.previous);
            setToast(null);
            const params = new URLSearchParams(window.location.search);
            params.delete("from");
            const query = params.toString();
            router.replace(`/my${query ? `?${query}` : ""}`, { scroll: false });
          },
        }
      : toast?.action === "login"
        ? {
            label: "로그인",
            onClick: () => {
              logEvent("notification_login_tap", { screen: "5-1" });
              router.push("/login?entry=notification");
            },
          }
        : undefined;

  // 분석 완료 알림은 앱 출시 때 추가(RTN_008). 그때까지 알림 줄은 알림 띠만 띄운다
  function showNotifyToast() {
    // 미리 보기 계정으로 연 화면은 세지 않는다
    if (info.account === null)
      logEvent("notification_menu_tap", {
        screen: "5-1",
        props: { logged_in: loggedIn },
      });
    setToast((prev) => {
      const id = (prev?.id ?? 0) + 1;
      return signedIn
        ? {
            id,
            message: (
              <span className="block text-center">
                알림은 준비 중이에요.
                <br />
                결과는 기록 › 분석 요청에서 볼 수 있어요.
              </span>
            ),
          }
        : {
            id,
            message: (
              <>
                로그인하면 알림을 받을 수 있어요.
                <br />
                지금은 준비 중이에요.
              </>
            ),
            action: "login",
          };
    });
  }

  return (
    <>
      <main className="flex flex-col bg-bg-page pt-safe pb-[calc(80px+var(--safe-bottom))]">
        <TopBar
          root
          title="내 정보"
          right={
            <>
              <TopBarButton asChild aria-label="검색">
                <Link href="/search">
                  <IconSearch />
                </Link>
              </TopBarButton>
              <TopBarButton asChild aria-label="설정">
                {/* 로그인 후 미리보기면 설정도 로그인 후로 연다(API를 붙이면 설정이 로그인 상태를 직접 읽는다) */}
                <Link
                  href={info.account ? "/settings?state=login" : "/settings"}
                >
                  <IconSettings />
                </Link>
              </TopBarButton>
            </>
          }
        />

        {/* 로그인했는데 계정 정보를 받는 중이면 로그인 권유를 띄우지 않고 비워 둔다. 못 받았으면 다시 시도를 둔다(그린 화면이
            없어 다른 화면의 불러오지 못했을 때와 같은 모양). 받았는데 보일 계정이 없으면(애플 계정) 비워 둔다 */}
        {account ? (
          <AccountRow account={account} />
        ) : loggedIn ? (
          summary.isError &&
          !summary.data && (
            <ErrorState
              title="계정 정보를 불러오지 못했어요"
              onRetry={() => void summary.refetch()}
              retryKind="secondary"
            />
          )
        ) : (
          <LoginPrompt />
        )}

        <Band />
        <ValueLinkRow
          href="/my/goal"
          title="내 목표"
          value={GOAL_LABEL[goal]}
          action="바꾸기"
        />
        <Divider />
        <ValueLinkRow
          // 미리보기 연결: 맞춘 뒤 → 5-7(이미 맞췄을 때) · 로그인 후 → 5-7(동의 전). 실제로는 5-7이 계정 상태로 모양을 정한다
          href={
            info.bodyKcal
              ? "/my/body?state=saved"
              : info.account
                ? "/my/body?state=login"
                : "/my/body"
          }
          title="내 몸에 맞추기"
          value={
            bodyKcal
              ? `${bodyKcal.toLocaleString("ko-KR")}kcal 기준`
              : "기본 2,000kcal"
          }
          action={bodyKcal ? "고치기" : "맞추기"}
        />

        <Band />
        <ListRow
          title="점수 기준 보기"
          href="/grade-guide"
          onClick={() =>
            logEvent("grade_criteria_view", {
              screen: "5-1",
              props: { entry: "my" },
            })
          }
        />
        <Divider />
        {signedIn ? (
          // 【최종】 메모 「안 정함: 켜고 끄기 모양(출시 때 다시 정함)」. 지금은 꺼진 채로 두고 누르면 알림 띠만 띄운다
          <ListRow
            title="알림"
            description="분석이 끝나면 알려 드려요"
            toggle={{ checked: false, onChange: showNotifyToast }}
          />
        ) : (
          <ListRow
            title="알림"
            description="분석이 끝나면 알려 드려요"
            onClick={showNotifyToast}
          />
        )}
        <Divider />
        <ListRow title="문의하기" href={inquiryUrl} />
        <Divider />
        {/* 로그인하지 않아도 열린다 */}
        <ListRow title="이용 통계" href="/my/analytics" />
      </main>

      {toast && (
        <Toast key={toast.id} message={toast.message} action={toastAction} />
      )}
    </>
  );
}

function LoginPrompt() {
  return (
    <div className="px-5 pt-2 pb-6">
      <div className="flex flex-col gap-3.5 rounded-md bg-bg-tint p-5">
        <p className="text-body1-medium text-text-strong">
          로그인하면 폰을 바꿔도
          <br />
          기록이 남아요
        </p>
        <Button asChild kind="secondary" size="M" className="w-full">
          <Link href="/login">카카오, 네이버, 구글로 로그인</Link>
        </Button>
      </div>
    </div>
  );
}

function AccountRow({ account }: { account: MyAccount }) {
  return (
    // 닉네임은 글자 모양으로 찾을 수 없어 화면 기록(PostHog)에서 통째로 가린다(lib/analytics/posthog.ts)
    <div className="ph-mask ph-sensitive flex items-center gap-3.5 px-5 pt-2 pb-6">
      <span
        aria-hidden
        className="flex size-14 shrink-0 items-center justify-center rounded-full bg-bg-tint text-title2 text-text-body"
      >
        {/* 이모지로 시작하는 닉네임도 한 글자째로 자르게 코드 포인트 단위로 센다 */}
        {Array.from(account.nickname)[0]}
      </span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="truncate text-body1-medium text-text-strong">
          {account.nickname}
        </span>
        <span className="text-body2 text-text-sub">
          {PROVIDER_LABEL[account.provider]}로 연결됨
        </span>
      </span>
    </div>
  );
}

/** 왼쪽 이름 · 오른쪽 지금 값 + 작은 「바꾸기 ›」. 줄 전체가 링크다 */
function ValueLinkRow({
  href,
  title,
  value,
  action,
}: {
  href: string;
  title: string;
  value: string;
  action: string;
}) {
  return (
    <Link href={href} className="flex items-center gap-1 bg-bg-page pr-5">
      <span className="flex min-w-0 flex-1 items-center gap-3 py-4 pr-2 pl-5">
        <span className="flex-1 text-body1 text-text-strong">{title}</span>
        <span className="shrink-0 text-body1-medium text-text-sub">
          {value}
        </span>
      </span>
      <span className="flex shrink-0 items-center text-body2-medium text-text-sub">
        {action}
        <IconChevronRight className="size-4 text-icon-sub" />
      </span>
    </Link>
  );
}
