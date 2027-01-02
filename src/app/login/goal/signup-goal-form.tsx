"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";

import type { Goal } from "@/app/my/_fixtures";
import { usePickGoal } from "@/app/my/goal/use-pick-goal";
import { GOAL_CARDS } from "@/app/my/goals";
import { BottomCta } from "@/components/common/bottom-cta";
import { Button } from "@/components/common/button";
import { SelectCard } from "@/components/common/select-card";
import { Toast } from "@/components/common/toast";
import {
  adsConsentChangedAt,
  adsConsentMessage,
} from "@/components/consent/ads-consent";
import { markAdsNoticeShown } from "@/lib/auth/progress";
import { useMyConsents } from "@/lib/consent/queries";

import { useSignedInOrLeave } from "../use-signed-in";

/*
 * 5-6c 목표 카드. 1-5 목표 선택과 같은 모양(soft 카드)이고 카드를 눌러도 바로 넘어가지 않는다. 설명 문장은 【최종】 5-6c대로.
 * 「다음」 → 고른 목표를 기기와 계정에 저장(`usePickGoal`) →
 * 몸 정보에 동의했으면 5-7 내 몸에 맞추기(가입 중), 아니면 5-6b 연결 완료.
 */
export function SignupGoalForm({
  goal: initialGoal,
}: {
  goal: Goal | undefined;
}) {
  const router = useRouter();
  const signedIn = useSignedInOrLeave((result) => result.signup !== undefined);
  const bodyConsent = signedIn?.signup?.body ?? false;
  const adsConsent = signedIn?.signup?.adsNotice ?? false;
  const consents = useMyConsents({ enabled: adsConsent });
  const pickGoal = usePickGoal("5-6c");
  const [goal, setGoal] = useState(initialGoal);
  const [missing, setMissing] = useState(false);
  const missingId = useId();

  function next() {
    if (!goal) {
      setMissing(true);
      // 무엇을 할지 바로 알게 첫 카드로 초점을 옮긴다(5-6 필수 줄과 같음)
      document.querySelector<HTMLInputElement>('input[name="goal"]')?.focus();
      return;
    }
    pickGoal(goal);
    // 5-6b에서 뒤로 와도 광고성 정보 알림을 다시 띄우지 않는다(UI 남은 질문 63)
    markAdsNoticeShown();
    // 5-7 가입 중의 목표는 기기 목표 쿠키로 읽는다
    router.push(bodyConsent ? "/my/body?signup=1" : "/login/done");
  }

  if (!signedIn) return null;

  return (
    <>
      <main className="flex flex-1 flex-col">
        <h1 className="px-5 pt-2 pb-4 text-title1 text-text-strong">
          어떤 목표로 볼까요?
        </h1>
        {missing && (
          <p
            id={missingId}
            role="alert"
            className="px-5 pb-3 text-body2 text-text-danger"
          >
            목표를 골라 주세요.
          </p>
        )}
        {/* ph-no-capture: 화면 기록(PostHog)에서 고른 목표가 보이지 않게 통째로 가린다(1-5와 같음) */}
        <fieldset
          aria-describedby={missing ? missingId : undefined}
          className="ph-no-capture flex flex-col gap-3 px-5"
        >
          <legend className="sr-only">목표</legend>
          {GOAL_CARDS.map((g) => (
            <SelectCard
              key={g.value}
              variant="soft"
              name="goal"
              value={g.value}
              checked={goal === g.value}
              onChange={() => {
                setGoal(g.value);
                setMissing(false);
              }}
              className="min-h-31"
              title={g.title}
              description={
                <span className="whitespace-pre-line">{g.description}</span>
              }
              imageSize="L"
              image={
                <Image
                  src={g.image}
                  width={g.size}
                  height={g.size}
                  sizes="80px"
                  alt=""
                />
              }
            />
          ))}
        </fieldset>
        <p className="mt-3 px-5 text-body2 text-text-sub">
          단백질, 당류, 나트륨은 두 목표 모두 같은 기준으로 봐요.
          <br />
          고민되면 다이어트로 시작해 보세요.
          <br />내 정보에서 언제든 바꿀 수 있어요.
        </p>
      </main>
      <BottomCta className="sticky bottom-0">
        <Button className="flex-1" onClick={next}>
          다음
        </Button>
      </BottomCta>
      {/* 5-6에서 광고성 정보 수신에 동의했으면 다음 화면 위에 날짜를 알린다(법 의무, 【최종】 5-6 메모).
          가입 응답에는 기록된 시각이 없어 따로 조회한다. 기다리느라 알림이 빠지지 않게 바로 띄우고, 오면 날짜만 바뀐다 */}
      {adsConsent && (
        <Toast
          message={adsConsentMessage(true, adsConsentChangedAt(consents.data))}
          className="bottom-[calc(76px+var(--safe-bottom))]"
        />
      )}
    </>
  );
}
