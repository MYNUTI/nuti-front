"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";

import { BackButton } from "@/components/common/back-button";
import { BottomCta } from "@/components/common/bottom-cta";
import { Button } from "@/components/common/button";
import { ConfirmSheet } from "@/components/common/sheet";
import { TopBar } from "@/components/common/top-bar";
import { BodyConsentSheet } from "@/components/consent/consent-sheets";
import { bodyKeys } from "@/lib/body/keys";
import { useSaveBodyProfile } from "@/lib/body/queries";
import type { BodyProfileState, KcalBand } from "@/lib/body/types";
import { useChangeConsent } from "@/lib/consent/queries";

import { BodyForm, fieldName } from "./body-form";
import {
  BODY_FIELDS,
  type BodyErrors,
  type BodyInput,
  type BodyProfile,
  validateBody,
} from "./body-input";
import { estimateDailyKcal, toKcalBand, toSavedDailyKcal } from "./body-kcal";
import { BodyResult } from "./body-result";
import { resultCopy } from "./result-copy";
import {
  forgetSignupFromBody,
  rememberSignupFromBody,
} from "@/app/login/signup-origin";

/*
 * 5-7 내 몸에 맞추기의 모양(【최종】 6장 중 시트를 뺀 5장):
 *   guest — 로그인 전. 입력 칸 없이 안내 + 「가입하고 맞추기」
 *   consent — 로그인 후 몸 정보 동의 전. 안내 + 「동의하고 맞추기」(→ 동의 시트 → input)
 *   input — 동의한 뒤 처음 입력. 빈 칸 + 「계산하기」
 *   saved — 이미 맞췄을 때. 저장한 값 + 상단 「지우기」(→ 5-7c) + 「계산하기」
 *   signup — 가입 중(5-6c 다음). 「저장하고 시작하기」 + 「나중에 할게요」
 * input · saved에서 「계산하기」를 누르면 같은 주소에 `?step=result`를 붙여 5-7b 계산 결과를 보인다.
 * 입력값은 화면 안 상태로만 넘겨 민감정보가 주소에 남지 않고, 브라우저 뒤로도 적은 값 그대로 입력으로 돌아온다.
 * 모양은 계정 상태로 정한다(`BodyFromAccount`). 몸 정보는 계정에만 저장하고 기기에는 두지 않는다(2026-12-13 결정):
 *   동의하고 맞추기 → `PUT /me/consents/BODY_PROFILE` · 결과의 확인 버튼 · 가입 중 「저장하고 시작하기」 → `PUT /me/body-profile`
 *   (하루 필요 칼로리는 기기가 계산해 보낸다) · 5-7c 「철회하고 지우기」 → 몸 정보 동의 철회(서버가 몸 정보를 지운다, 시트 문구대로).
 * 실패하면 화면에 남고 공통 알림 띠가 뜬다. 미리보기(`preview`, 토큰 없음)는 API 없이 예전처럼 화면만 바꾼다
 */
export type BodyMode = "guest" | "consent" | "input" | "saved" | "signup";

const BACK_FALLBACK: Record<Exclude<BodyMode, "signup">, string> = {
  guest: "/my",
  consent: "/my?state=login",
  input: "/my?state=login",
  // 「맞춘 뒤」 미리보기(?state=body)는 「다시 계산했어요」 알림을 띄워 쓰지 않는다
  saved: "/my?state=login",
};

function Head({
  title,
  description,
  headingRef,
}: {
  title: string;
  description: string;
  headingRef?: React.Ref<HTMLHeadingElement>;
}) {
  return (
    <div className="flex flex-col gap-2 px-5 pt-1 pb-4">
      <h2
        ref={headingRef}
        tabIndex={headingRef ? -1 : undefined}
        className="text-title1 whitespace-pre-line text-text-strong outline-none"
      >
        {title}
      </h2>
      <p className="text-body1 break-keep whitespace-pre-line text-text-sub">
        {description}
      </p>
    </div>
  );
}

/** 입력 칸 없는 안내(guest · consent). 마지막 줄 이름만 다르다 */
function Guide({ withoutLabel }: { withoutLabel: string }) {
  const rows = [
    {
      label: "맞추면 바뀌는 것",
      body: "다이어트 점수의 하루 칼로리 기준\n(기본 2,000kcal → 내 몸에 맞춘 값)\n영양성분 %와 아쉬운 점의 기준\n(포장지의 1일 기준치 → 내 하루 기준)",
    },
    {
      label: "그대로인 것",
      body: "근육 증가 점수,\n다이어트 점수에서 칼로리 말고 매기는 방식",
    },
    { label: withoutLabel, body: "스캔, 점수, 비교는 그대로 쓸 수 있어요" },
  ];
  return (
    <dl className="mx-5 flex flex-col gap-3 rounded-md bg-bg-tint p-4">
      {rows.map((row) => (
        <div key={row.label} className="flex flex-col gap-0.5">
          <dt className="text-[13px] leading-5 font-bold text-text-sub">
            {row.label}
          </dt>
          <dd className="text-[15px] leading-[23px] font-medium whitespace-pre-line text-text-strong">
            {row.body}
          </dd>
        </div>
      ))}
    </dl>
  );
}

// 동의하기 전 계정의 몸 정보. 동의 철회 때 서버가 몸 정보를 지우므로 동의 전 계정에는 저장한 값이 없다
const NOT_SAVED: BodyProfileState = {
  values: null,
  dailyKcal: null,
  kcalBand: 2000,
};

export function BodyScreen({
  mode: accountMode,
  initial,
  savedBand = 2000,
  step,
  preview,
}: {
  mode: BodyMode;
  initial: BodyInput;
  /** 지금 점수에 쓰는 구간. 맞추기 전이면 기본 2,000 */
  savedBand?: KcalBand;
  /** `?step=result` — 5-7b 계산 결과 */
  step?: "result";
  /** 미리보기 주소로 연 화면(토큰 없음). API를 부르지 않는다 */
  preview: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const changeConsent = useChangeConsent("5-7");
  const saveBody = useSaveBodyProfile(
    accountMode === "signup" ? "5-7" : "5-7b",
  );
  const busy = changeConsent.isPending || saveBody.isPending;
  // 실제 화면은 계정 상태(동의 · 저장한 값)가 바뀌면 모양도 따라 바뀐다. 미리보기만 동의하면 화면 안에서 input으로 바꾼다
  const [previewMode, setPreviewMode] = useState(accountMode);
  // 5-7c 철회를 보내는 동안의 모양. 성공하면 계정 상태가 먼저 「동의 전」으로 바뀌고 이동은 그 뒤라, 안내 화면이 잠깐
  // 보이지 않게 지금 모양을 붙잡아 둔다
  const [leavingMode, setLeavingMode] = useState<BodyMode | null>(null);
  const mode = preview ? previewMode : (leavingMode ?? accountMode);
  const [input, setInput] = useState(initial);
  // 저장하면 계정 값이 새 구간으로 바뀐다. 화면을 떠나기 전에 5-7b 문장이 바뀌지 않게 처음 값을 쓴다
  const [bandBefore] = useState(savedBand);
  const [errors, setErrors] = useState<BodyErrors>({});
  const [sheet, setSheet] = useState<"consent" | "delete" | null>(null);
  // 동의하면 「동의하고 맞추기」 버튼이 사라져 시트가 초점을 돌려줄 곳이 없다. 새로 나온 입력 화면 제목으로 옮긴다
  const formHeading = useRef<HTMLHeadingElement>(null);
  const [agreed, setAgreed] = useState(false);
  useEffect(() => {
    if (agreed && sheet === null) formHeading.current?.focus();
  }, [agreed, sheet]);

  // 계산한 값. 「계산하기」로 결과에 갈 때 채운다
  const [calculated, setCalculated] = useState<BodyProfile | null>(null);
  const resultHeading = useRef<HTMLHeadingElement>(null);
  const showResult = step === "result" && calculated !== null;

  /** 지금 주소 값에 step만 붙이거나 뺀다(state · signup 등 다른 값은 그대로) */
  function withStep(next: "result" | null) {
    const params = new URLSearchParams(searchParams.toString());
    if (next) params.set("step", next);
    else params.delete("step");
    const query = params.toString();
    return query ? `${pathname}?${query}` : pathname;
  }

  // 새로 고침 등으로 계산한 값 없이 결과 주소에 오면 입력 화면 주소로 바꾼다
  useEffect(() => {
    if (step !== "result" || calculated !== null) return;
    const params = new URLSearchParams(searchParams.toString());
    params.delete("step");
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, {
      scroll: false,
    });
  }, [step, calculated, router, pathname, searchParams]);

  // 결과 ↔ 입력이 바뀌면 화면 읽기 프로그램이 새 내용을 알게 그 화면 제목으로 초점을 옮긴다
  // (돌아올 때는 초점을 받던 결과 제목이 사라져 그대로 두면 초점을 잃는다)
  const wasResult = useRef(showResult);
  useEffect(() => {
    if (showResult) resultHeading.current?.focus();
    else if (wasResult.current) formHeading.current?.focus();
    wasResult.current = showResult;
  }, [showResult]);

  const doneHref = "/login/done";

  /** 5-7b 확인 버튼 · 가입 중 「저장하고 시작하기」. 하루 필요 칼로리를 함께 계정에 저장한다 */
  function save(profile: BodyProfile, then: () => void) {
    if (preview) {
      then();
      return;
    }
    if (busy) return;
    saveBody.mutate(
      { ...profile, dailyKcal: toSavedDailyKcal(estimateDailyKcal(profile)) },
      { onSuccess: then },
    );
  }

  function change(patch: Partial<BodyInput>) {
    setInput((prev) => ({ ...prev, ...patch }));
    // 고친 칸의 오류 문장만 지운다
    setErrors((prev) => {
      const next = { ...prev };
      for (const key of Object.keys(patch))
        delete next[key as keyof BodyErrors];
      return next;
    });
  }

  /** 버튼은 회색으로 막지 않고, 누르면 검사해 칸 아래 문장을 띄운다(메모) */
  function submit(onValid: (profile: BodyProfile) => void) {
    const result = validateBody(input);
    if (!result.ok) {
      setErrors(result.errors);
      const first = BODY_FIELDS.find((field) => result.errors[field]);
      if (first)
        document
          .querySelector<HTMLInputElement>(`[name="${fieldName(first)}"]`)
          ?.focus();
      return;
    }
    setErrors({});
    onValid(result.profile);
  }

  const form =
    !showResult && (mode === "input" || mode === "saved" || mode === "signup");
  const kcal = calculated && estimateDailyKcal(calculated);
  const band = kcal !== null ? toKcalBand(kcal) : null;
  const copy = band !== null ? resultCopy(band, bandBefore) : null;

  return (
    <div className="flex min-h-dvh flex-col bg-bg-page pt-safe">
      <TopBar
        title="내 몸에 맞추기"
        left={
          <BackButton
            fallbackHref={
              showResult
                ? withStep(null)
                : mode === "signup"
                  ? "/login/goal"
                  : preview
                    ? BACK_FALLBACK[mode]
                    : "/my"
            }
          />
        }
        right={
          mode === "saved" &&
          !showResult && (
            <Button kind="text" size="S" onClick={() => setSheet("delete")}>
              지우기
            </Button>
          )
        }
      />

      <main className="flex flex-1 flex-col">
        {mode === "guest" && (
          <>
            <Head
              title={"내 몸에 맞춘 점수는\n가입하고 볼 수 있어요"}
              description={
                "키, 체중, 활동량으로 하루 필요 칼로리를 계산해\n다이어트 점수와 영양성분 기준을 맞춰요."
              }
            />
            <div className="pt-2">
              <Guide withoutLabel="가입이나 동의 없이도" />
            </div>
          </>
        )}
        {mode === "consent" && (
          <>
            <Head
              title={"몸 정보 동의를 켜면\n맞출 수 있어요"}
              description="동의한 몸 정보와 하루 필요 칼로리는 계정에 저장해요."
            />
            <div className="pt-2">
              <Guide withoutLabel="동의 없이도" />
            </div>
          </>
        )}
        {showResult && calculated && kcal !== null && band && copy && (
          <BodyResult
            profile={calculated}
            kcal={kcal}
            band={band}
            sections={copy.sections}
            headingRef={resultHeading}
          />
        )}
        {form && (
          <>
            <Head
              title="몸 정보를 알려 주세요"
              description="하루 필요 칼로리와 영양성분 기준을 내 몸에 맞춰요."
              headingRef={formHeading}
            />
            <BodyForm value={input} errors={errors} onChange={change} />
          </>
        )}
      </main>

      {mode === "guest" && (
        <BottomCta className="sticky bottom-0">
          {/* 가입 흐름(5-6a → 5-6 → 5-6c)을 거쳐 몸 정보에 동의했으면 가입 중 5-7로 돌아온다 */}
          <Button asChild className="flex-1">
            <Link href="/login" onClick={rememberSignupFromBody}>
              가입하고 맞추기
            </Link>
          </Button>
        </BottomCta>
      )}
      {mode === "consent" && (
        <BottomCta className="sticky bottom-0">
          <Button className="flex-1" onClick={() => setSheet("consent")}>
            동의하고 맞추기
          </Button>
        </BottomCta>
      )}
      {form && (mode === "input" || mode === "saved") && (
        <BottomCta className="sticky bottom-0">
          <Button
            className="flex-1"
            onClick={() =>
              submit((profile) => {
                setCalculated(profile);
                router.push(withStep("result"));
              })
            }
          >
            계산하기
          </Button>
        </BottomCta>
      )}
      {showResult && copy && (
        <BottomCta className="sticky bottom-0">
          <Button
            // 버튼 이름도 구간마다 달라(「확인했어요」 · 「N,NNNkcal 기준으로 보기」) 녹화에서 가린다
            className="ph-mask flex-1"
            aria-disabled={busy}
            onClick={() =>
              calculated &&
              // replace: 저장한 뒤 뒤로 가기로 결과 화면에 돌아오지 않게 한다. 5-1은 「다시 계산했어요」를 띄운다
              save(calculated, () =>
                router.replace(preview ? "/my?state=body" : "/my?notice=body"),
              )
            }
          >
            {copy.button}
          </Button>
        </BottomCta>
      )}
      {mode === "signup" && (
        <BottomCta
          className="sticky bottom-0"
          textAction={
            // 값 없이 5-6b로. 나중에 5-1 「내 몸에 맞추기」에서 맞춘다(메모)
            <Button asChild kind="text" size="M" className="w-full">
              <Link href={doneHref}>나중에 할게요</Link>
            </Button>
          }
        >
          <Button
            className="flex-1"
            aria-disabled={busy}
            onClick={() =>
              submit((profile) =>
                save(profile, () => {
                  // 몸 정보를 넣었으니 5-6b는 기본 모양(「내 몸에 맞추기」를 다시 권하지 않는다)
                  forgetSignupFromBody();
                  router.push(doneHref);
                }),
              )
            }
          >
            저장하고 시작하기
          </Button>
        </BottomCta>
      )}

      <BodyConsentSheet
        open={sheet === "consent"}
        onOpenChange={(open) => !open && setSheet(null)}
        onAgree={() => {
          if (preview) {
            setPreviewMode("input");
            setAgreed(true);
            return;
          }
          if (busy) return;
          // 동의가 저장되면 몸 정보 조회가 켜진다. 그 응답을 기다리는 동안 「불러오는 중」으로 바뀌어 이 화면이 다시
          // 그려지지 않게 저장 전 값을 먼저 넣는다(동의 전에는 쓰지 않는 값이고, 동의 뒤에는 다시 받아 바뀐다)
          if (!queryClient.getQueryData(bodyKeys.mine()))
            queryClient.setQueryData(bodyKeys.mine(), NOT_SAVED);
          changeConsent.mutate(
            { item: "BODY_PROFILE", agreed: true },
            { onSuccess: () => setAgreed(true) },
          );
        }}
      />
      {/* 5-7c 내 몸에 맞춤(지우기 확인) */}
      <ConfirmSheet
        open={sheet === "delete"}
        onOpenChange={(open) => !open && setSheet(null)}
        dismissible
        danger
        title="내 몸에 맞춘 값을 지울까요?"
        description="이 기기에 저장한 몸 정보를 지우고 다이어트 점수와 성분 비교를 기본 2,000kcal로 다시 계산해요. 계정에 저장한 몸 정보도 지우고 몸 정보 동의도 철회돼요."
        cancelLabel="그대로 두기"
        confirmLabel="철회하고 지우기"
        // replace: 뒤로 가기로 지운 값이 채워진 5-7에 돌아오지 않게 한다
        onConfirm={() => {
          if (preview) {
            router.replace("/my?state=login");
            return;
          }
          if (busy) return;
          setLeavingMode(mode);
          changeConsent.mutate(
            { item: "BODY_PROFILE", agreed: false },
            {
              onSuccess: () => router.replace("/my"),
              onError: () => setLeavingMode(null),
            },
          );
        }}
      />
    </div>
  );
}
