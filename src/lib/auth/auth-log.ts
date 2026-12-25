import type { LoginEntry } from "@/lib/auth/progress";
import type { LoginProvider, SignedIn, SignupInput } from "@/lib/auth/types";
import { logEvent } from "@/lib/logging/track";

/** 로그인을 마쳤다(`login_complete`). 이 기기의 기록이 계정으로 옮겨졌으면 `record_merge`도 남긴다 */
export function logLoginComplete(
  result: SignedIn,
  {
    screen,
    provider,
    entry,
  }: { screen: string; provider: LoginProvider; entry: LoginEntry | null },
) {
  logEvent("login_complete", {
    screen,
    props: {
      provider,
      new_user: result.newUser,
      ...(entry && { entry }),
    },
  });
  if (!result.merged || result.mergedRecordCount === 0) return;
  logEvent("record_merge", {
    screen,
    props: {
      saved_products: result.merged.savedProducts,
      goals: result.merged.goals,
      history: result.merged.history,
      analysis_requests: result.merged.analysisRequests,
      reports: result.merged.reports,
      merged: !result.newUser,
    },
  });
}

/** 가입 동의를 마쳤다(`signup_consent`). 몸 정보에 동의했으면 `body_profile_consent`도 남긴다 */
export function logSignupConsent({ agreements }: SignupInput) {
  const body = agreements.BODY_PROFILE === true;
  logEvent("signup_consent", {
    screen: "5-6",
    props: { marketing: agreements.MARKETING === true, body_profile: body },
  });
  if (body) logEvent("body_profile_consent", { screen: "5-6", props: {} });
}
