import type { SignupInput } from "@/lib/auth/types";
import type { ConsentItems } from "@/lib/consent/types";

/** 5-6 동의 줄의 체크 값 */
export type AgreeChecks = {
  age: boolean;
  terms: boolean;
  privacy: boolean;
  ads: boolean;
  goalSave: boolean;
  body: boolean;
};

/**
 * 5-6 체크 → 가입 요청(`POST /auth/signup`). 약관 · 처리방침 판은 가입 동의 항목(`GET /meta/consent-items`)이 준 지금
 * 판을 보낸다(다르면 서버가 409 `POLICY_VERSION_CONFLICT`). 목표 저장 · 몸 정보 동의문의 판은 화면에 판이 없어 보내지
 * 않는다(선택 값). 목표는 `useSignup`이 「목표 계정 저장」에 동의했을 때만 기기 목표를 붙인다
 */
export function toSignupInput(
  signupToken: string,
  checks: AgreeChecks,
  items: ConsentItems | undefined,
): SignupInput {
  return {
    signupToken,
    agreements: {
      AGE_14: checks.age,
      TERMS: checks.terms,
      PRIVACY: checks.privacy,
      MARKETING: checks.ads,
      GOAL_ACCOUNT: checks.goalSave,
      BODY_PROFILE: checks.body,
    },
    termsVersion: items?.termsVersion ?? undefined,
    privacyVersion: items?.privacyVersion ?? undefined,
  };
}
