"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import type { Goal } from "@/app/my/_fixtures";
import { GOAL_LABEL } from "@/app/my/goals";
import { BackButton } from "@/components/common/back-button";
import { Button } from "@/components/common/button";
import { ErrorState } from "@/components/common/empty-state";
import { ListRow } from "@/components/common/list-row";
import { ConfirmSheet } from "@/components/common/sheet";
import { Toast } from "@/components/common/toast";
import { TopBar, TopBarButton } from "@/components/common/top-bar";
import { adsConsentMessage } from "@/components/consent/ads-consent";
import {
  BodyConsentSheet,
  GoalSaveConsentSheet,
} from "@/components/consent/consent-sheets";
import { IconSearch } from "@/components/icons";
import { LoadingText } from "@/components/common/loading-line";
import { useIsLoggedIn } from "@/lib/auth/session";
import { useChangeConsent, useMyConsents } from "@/lib/consent/queries";

import {
  CONSENT_ITEM,
  pendingKey,
  toConsents,
  withPending,
  type ConsentKey as Key,
  type Consents,
} from "./to-consents";

// 미리보기(`?state=login`) 처음 값. 【최종】 그림대로 목표 저장 켬 · 몸 정보 켬 · 광고성 정보 꺼짐
const PREVIEW_CONSENTS: Consents = { goalSave: true, body: true, ads: false };

/** 켤 때(goalSave · body는 알릴 4가지 시트) · 끌 때(철회 확인 시트) 띄우는 시트 */
type Sheet = { key: Key; action: "agree" | "revoke" } | null;

const ROW_LABEL: Record<Key, string> = {
  goalSave: "목표 저장(민감정보)",
  body: "몸 정보 수집 · 이용(민감정보)",
  ads: "광고성 정보 수신",
};

// 철회 확인 시트(5-5b 동의 철회 확인 · 목표 저장 철회 확인). 광고성 정보는 같은 틀이고 문장이 그림에 없다(UI 플랜 남은 질문 70)
const REVOKE: Record<
  Key,
  { title: string; description: string; confirm: string }
> = {
  goalSave: {
    title: "목표 저장 동의를 철회할까요?",
    description:
      "철회하면 계정에 저장한 목표가 바로 지워지고,\n점수는 이 기기에 저장한 목표로 계산해요.",
    confirm: "철회하고 지우기",
  },
  body: {
    title: "몸 정보 동의를 철회할까요?",
    description:
      "철회하면 계정과 이 기기에 저장한 몸 정보가 바로 지워지고,\n다이어트 점수는 기본 2,000kcal로 다시 계산해요.",
    confirm: "철회하고 지우기",
  },
  ads: {
    title: "광고성 정보 수신을 철회할까요?",
    description: "철회하면 앞으로 광고성 정보를 보내지 않아요.",
    // 지울 것이 없어 「지우기」를 뺀다
    confirm: "철회하기",
  },
};

const ROW_CLASS = "py-3.5";

/*
 * 로그인했으면 내 동의(`GET /me/consents`)를 보이고, 켜고 끄면 서버에 저장한다(`PUT /me/consents/{item}`, `useChangeConsent`).
 * 목표 저장을 켜면 기기 목표도 계정에 저장되고, 철회하면 서버가 계정 목표 · 몸 정보를 지운다(시트 문구와 같음).
 * 보내는 동안은 고른 값으로 보이고, 실패하면 원래 값으로 돌아가며 공통 알림 띠가 뜬다. 「철회했어요」 · 광고성 정보
 * 날짜 알림은 저장된 뒤에만 띄운다(법 의무 알림이 실제 기록과 어긋나지 않게).
 * 미리보기(`?state=login`, 토큰 없음)는 API를 부르지 않고 화면 안 상태로만 바꾼다
 */
export function ConsentScreen({
  previewLoggedIn,
  goal,
}: {
  previewLoggedIn: boolean;
  /** 이 기기의 목표(목표 저장 시트 문장). 고른 적이 없으면 없음 */
  goal: Goal | undefined;
}) {
  const router = useRouter();
  const signedIn = useIsLoggedIn();
  const preview = previewLoggedIn && !signedIn;
  const loggedIn = signedIn || preview;
  const mine = useMyConsents({ enabled: signedIn });
  const change = useChangeConsent();
  const [previewConsents, setPreviewConsents] = useState(PREVIEW_CONSENTS);
  const pending = change.isPending ? change.variables : undefined;
  const server = mine.data ? toConsents(mine.data) : null;
  const savingKey = pendingKey(pending);
  const consents: Consents | null = preview
    ? previewConsents
    : withPending(server, pending);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [toast, setToast] = useState<{ id: number; message: string } | null>(
    null,
  );

  function notify(message: string) {
    setToast((prev) => ({ id: (prev?.id ?? 0) + 1, message }));
  }

  function changed(key: Key, on: boolean) {
    if (key === "ads") notify(adsConsentMessage(on));
    // 【최종】 메모: 실제로 철회했을 때만 「철회했어요」
    else if (!on) notify("철회했어요");
  }

  function set(key: Key, on: boolean) {
    if (preview) {
      setPreviewConsents((prev) => ({ ...prev, [key]: on }));
      changed(key, on);
      return;
    }
    change.mutate(
      { item: CONSENT_ITEM[key], agreed: on },
      { onSuccess: () => changed(key, on) },
    );
  }

  // 시트가 떠 있는 동안 스위치는 바꾸기 전 모습으로 둔다(메모). 그래서 바로 바꾸지 않고 시트를 띄운다.
  // 하나를 저장하는 동안은 다른 줄을 바꾸지 않는다(응답이 항목 6개 전체라 늦게 온 응답이 먼저 바꾼 값을 덮는다)
  function press(key: Key) {
    if (!consents || change.isPending) return;
    const on = consents[key];
    if (on) setSheet({ key, action: "revoke" });
    // 광고성 정보는 켤 때 설명 창 없이 바로 켠다
    else if (key === "ads") set("ads", true);
    else setSheet({ key, action: "agree" });
  }

  const closeSheet = (open: boolean) => !open && setSheet(null);
  const revoking = sheet?.action === "revoke" ? sheet.key : null;

  return (
    <div className="flex min-h-dvh flex-col bg-bg-page pt-safe pb-safe">
      <TopBar
        title="동의 관리"
        left={
          <BackButton
            fallbackHref={preview ? "/settings?state=login" : "/settings"}
          />
        }
        right={
          <TopBarButton asChild aria-label="검색">
            <Link href="/search">
              <IconSearch />
            </Link>
          </TopBarButton>
        }
      />

      {loggedIn ? (
        <main className="flex flex-col pb-1">
          <p className="px-5 pt-3.5 pb-1 text-body2 text-text-sub">
            끄면 계정에 저장한 목표나 몸 정보가 지워져요.
          </p>
          {consents ? (
            (Object.keys(ROW_LABEL) as Key[]).map((key) => (
              <ListRow
                key={key}
                title={ROW_LABEL[key]}
                className={ROW_CLASS}
                toggle={{
                  checked: consents[key],
                  onChange: () => press(key),
                  "aria-busy": savingKey === key,
                }}
              />
            ))
          ) : mine.isError ? (
            <ErrorState
              title="동의 상태를 불러오지 못했어요"
              onRetry={() => void mine.refetch()}
              retryKind="secondary"
            />
          ) : (
            // 그린 화면이 없어 다른 목록의 「불러오는 중」과 같은 한 줄로 둔다
            <p
              role="status"
              className="py-3 text-center text-[13px] leading-4 text-text-sub"
            >
              <LoadingText />
            </p>
          )}
        </main>
      ) : (
        <main className="flex flex-col pb-2">
          <p className="px-5 pt-4 pb-1 text-body2 text-text-sub">
            로그인하면 동의를 바꿀 수 있어요.
          </p>
          <div className="px-5 py-2">
            <Button asChild kind="secondary" size="M" className="w-full">
              <Link href="/login">로그인하기</Link>
            </Button>
          </div>
          {/* 로그인 전에는 받은 동의가 없다. 흐린 줄 · 토글을 눌러도 5-6a 로그인(메모) */}
          {(Object.keys(ROW_LABEL) as Key[]).map((key) => (
            <ListRow
              key={key}
              title={ROW_LABEL[key]}
              className={`${ROW_CLASS} opacity-45`}
              toggle={{ checked: false, onChange: () => router.push("/login") }}
            />
          ))}
        </main>
      )}

      <GoalSaveConsentSheet
        open={sheet?.key === "goalSave" && sheet.action === "agree"}
        onOpenChange={closeSheet}
        goalLabel={goal && GOAL_LABEL[goal]}
        onAgree={() => set("goalSave", true)}
      />
      <BodyConsentSheet
        open={sheet?.key === "body" && sheet.action === "agree"}
        onOpenChange={closeSheet}
        onAgree={() => set("body", true)}
      />
      <ConfirmSheet
        open={revoking !== null}
        onOpenChange={closeSheet}
        dismissible
        danger
        title={revoking ? REVOKE[revoking].title : ""}
        description={revoking ? REVOKE[revoking].description : undefined}
        cancelLabel="그대로 두기"
        confirmLabel={revoking ? REVOKE[revoking].confirm : ""}
        onConfirm={() => revoking && set(revoking, false)}
      />

      {toast && <Toast key={toast.id} message={toast.message} />}
    </div>
  );
}
