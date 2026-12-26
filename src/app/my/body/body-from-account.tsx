"use client";

import { BackButton } from "@/components/common/back-button";
import { ErrorState } from "@/components/common/empty-state";
import { TopBar } from "@/components/common/top-bar";
import { LoadingText } from "@/components/common/loading-line";
import { useIsLoggedIn } from "@/lib/auth/session";
import { useBodyProfile } from "@/lib/body/queries";
import { useMyConsents } from "@/lib/consent/queries";

import { FIXTURE_BODY_PROFILE } from "./_fixtures";
import { EMPTY_BODY_INPUT, toBodyInput } from "./body-input";
import { estimateDailyKcal, toKcalBand } from "./body-kcal";
import { BodyScreen, type BodyMode } from "./body-screen";

/*
 * 5-7의 모양을 계정 상태로 정한다. 로그인 전 → guest · 몸 정보 동의 전 → consent · 저장한 값 없음 → input ·
 * 저장한 값 있음 → saved(그 값을 채움). 가입 중(`?signup=1`)은 5-6에서 몸 정보에 동의하고 온다.
 * 동의 상태(`GET /me/consents`)를 먼저 받고, 동의했을 때만 몸 정보(`GET /me/body-profile`, 동의 전이면 403)를 부른다.
 * 미리보기(`?state=`)는 토큰이 없을 때만 주소 값대로 그린다
 */
export function BodyFromAccount({
  previewMode,
  signup,
  step,
}: {
  /** 미리보기 주소 값으로 정한 모양. 미리보기가 아니면 null */
  previewMode: BodyMode | null;
  signup: boolean;
  step?: "result";
}) {
  const signedIn = useIsLoggedIn();
  const preview = !signedIn && previewMode !== null;
  const consents = useMyConsents({ enabled: signedIn && !signup });
  const bodyConsented = consents.data?.some(
    (s) => s.item === "BODY_PROFILE" && s.agreed,
  );
  const body = useBodyProfile({
    enabled: signedIn && !signup && bodyConsented === true,
  });

  if (signup)
    return (
      <BodyScreen
        mode="signup"
        initial={EMPTY_BODY_INPUT}
        step={step}
        preview={!signedIn}
      />
    );
  if (preview)
    return (
      <BodyScreen
        mode={previewMode}
        initial={
          previewMode === "saved"
            ? toBodyInput(FIXTURE_BODY_PROFILE)
            : EMPTY_BODY_INPUT
        }
        savedBand={
          previewMode === "saved"
            ? toKcalBand(estimateDailyKcal(FIXTURE_BODY_PROFILE))
            : undefined
        }
        step={step}
        preview
      />
    );
  if (!signedIn)
    return (
      <BodyScreen
        mode="guest"
        initial={EMPTY_BODY_INPUT}
        step={step}
        preview={false}
      />
    );

  const failed =
    (consents.isError && !consents.data) ||
    (bodyConsented && body.isError && !body.data);
  if (failed || !consents.data || (bodyConsented && !body.data))
    return (
      <div className="flex min-h-dvh flex-col bg-bg-page pt-safe">
        <TopBar
          title="내 몸에 맞추기"
          left={<BackButton fallbackHref="/my" />}
        />
        <main className="flex flex-1 flex-col">
          {failed ? (
            <ErrorState
              title="몸 정보를 불러오지 못했어요"
              onRetry={() =>
                void (consents.isError ? consents.refetch() : body.refetch())
              }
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
      </div>
    );

  const values = bodyConsented ? body.data?.values : null;
  return (
    <BodyScreen
      mode={!bodyConsented ? "consent" : values ? "saved" : "input"}
      // 처음 그릴 때의 값만 쓴다(그 뒤 입력은 화면 안 상태). 저장한 값은 받은 뒤에 그려 비어 있지 않다
      initial={values ? toBodyInput(values) : EMPTY_BODY_INPUT}
      savedBand={values ? body.data?.kcalBand : undefined}
      step={step}
      preview={false}
    />
  );
}
