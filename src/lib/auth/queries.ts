import {
  mutationOptions,
  useMutation,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import { rotateAnonymousId, saveTokens } from "@/lib/api/identity";
import { consentItemKeys } from "@/lib/consent/keys";
import {
  clearDeviceGoal,
  readDeviceGoal,
  setAccountGoalPending,
} from "@/lib/goal/device";
import { forgetOnboardingCompleted } from "@/lib/onboarding/storage";
import { applyAccountGoal } from "@/lib/goal/queries";
import { clearTokensAfterRefresh } from "@/lib/api/refresh";
import { postLogout, postOAuthLogin, postSignup } from "@/lib/auth/api";
import { toLoginResult, toSignedIn } from "@/lib/auth/mapper";
import { clearPendingSignup, clearSignedIn } from "@/lib/auth/progress";
import {
  broadcastSession,
  invalidateUserQueries,
  resetUserQueries,
} from "@/lib/auth/session";
import type {
  OAuthLoginRequestDto,
  SignedIn,
  SignedInTokenDto,
  SignupInput,
} from "@/lib/auth/types";
import { logEvent } from "@/lib/logging/track";
import { forgetVisit } from "@/lib/logging/visit";
import { deleteUser } from "@/lib/me/api";

// 조회 API가 없어 쿼리 키를 두지 않는다

/**
 * 로그아웃·탈퇴 뒤 이 기기의 세션을 끝낸다. 익명 ID도 새로 만들어 이전 기록과 끊는다. 로그인 · 가입 중 이 탭에 둔
 * 값(이전 계정의 이메일 · 닉네임, 가입 토큰)도 지운다. 「계정 저장 대기」도 지워 다음에 로그인할 다른 계정의 목표를
 * 이 기기 목표로 덮지 않는다
 */
async function endSession(queryClient: QueryClient) {
  clearSignedIn();
  clearPendingSignup();
  setAccountGoalPending(false);
  await clearTokensAfterRefresh(rotateAnonymousId);
  broadcastSession("logout");
  return resetUserQueries(queryClient);
}

/** 토큰을 받은 응답(가입한 계정·가입 완료)을 저장하고 화면 모델로 바꾼다 */
function signIn(dto: SignedInTokenDto) {
  saveTokens({ accessToken: dto.accessToken, refreshToken: dto.refreshToken });
  // 익명 ID는 그대로 둔다. 서버가 기록 병합에 실패하면 다음 로그인 때 같은 ID로 다시 옮긴다
  return toSignedIn(dto);
}

/** 로그인·가입이 끝난 뒤. 다른 탭에 알리고 사용자 조회를 다시 부른 뒤 계정 목표로 기기 목표를 맞춘다 */
async function afterSignIn(queryClient: QueryClient) {
  broadcastSession("login");
  await invalidateUserQueries(queryClient);
  // 목표를 못 맞춰도 로그인은 끝난다. 기기 목표로 계속 본다
  await applyAccountGoal(queryClient).catch(() => undefined);
}

// 서버가 이 토큰을 이미 로그인으로 보지 않는다(다른 기기에서 탈퇴해 비활성인 계정, 갱신이 거절된 직후).
// 다시 보내도 같은 401이라 이 기기만 정리한다
function isSessionGone(error: unknown) {
  return error instanceof ApiError && error.status === 401;
}

export const authMutations = {
  /**
   * `code`·`state`·`provider`는 백엔드 OAuth 콜백이 프론트 경로로 넘긴 값이다(`state`는 콜백이 확인한 뒤 함께 보낸다). 처음 로그인이면 토큰이 없어 저장하지
   * 않고 `SIGNUP_REQUIRED`(가입 토큰·회사 계정 정보)를 돌려준다. 화면은 5-6 가입 동의로 보낸다
   */
  login: (queryClient: QueryClient) =>
    mutationOptions({
      // 실패하면 5-6a가 「로그인하지 못했어요」를 보인다
      meta: { notifyError: false },
      mutationFn: async (body: OAuthLoginRequestDto) => {
        const dto = await postOAuthLogin(api, body);
        return dto.signupRequired ? toLoginResult(dto) : signIn(dto);
      },
      onSuccess: (result) => {
        if (result.status === "SIGNED_IN") return afterSignIn(queryClient);
      },
    }),
  /**
   * 5-6 「동의하고 시작하기」. 지금 기기 목표를 함께 보내 계정에도 저장되게 한다(가입 뒤 5-6c에서 다시 고르면
   * `usePickGoal`이 계정 목표도 바꾼다). 고른 목표는 필수 「개인정보 수집 · 이용」에 들어 있다(ONB_009). 약관·처리방침
   * 판이 바뀌어 거절되면 가입 동의 항목을 다시 불러 새 판을 보이게 한다
   */
  signup: (
    queryClient: QueryClient,
    onSignedUp?: (result: SignedIn, input: SignupInput) => void,
  ) =>
    mutationOptions({
      // 실패하면 5-6 가입 동의가 「가입을 마치지 못했어요」를 보인다
      meta: { notifyError: false },
      mutationFn: async (input: SignupInput) => {
        const dto = await postSignup(api, {
          ...input,
          goal: readDeviceGoal() ?? undefined,
        });
        return signIn(dto);
      },
      onSuccess: (result, input) => {
        onSignedUp?.(result, input);
        return afterSignIn(queryClient);
      },
      onError: (error) => {
        if (
          error instanceof ApiError &&
          error.code === "POLICY_VERSION_CONFLICT"
        )
          return queryClient.invalidateQueries({
            queryKey: consentItemKeys.all(),
          });
      },
    }),
  /** 네트워크·5xx로 실패하면 쿠키를 그대로 둔다. 서버의 토큰이 남아 있어 로그인 상태로 다시 시도하게 한다 */
  logout: (queryClient: QueryClient) =>
    mutationOptions({
      mutationFn: () => postLogout(api),
      // 이벤트는 익명 ID를 바꾸기 전에 보내 로그아웃한 사람의 기록에 이어지게 한다
      onSuccess: () => {
        logEvent("logout", { screen: "5-5" });
        return endSession(queryClient);
      },
      onError: (error) => {
        if (!isSessionGone(error)) return;
        logEvent("logout", { screen: "5-5" });
        return endSession(queryClient);
      },
    }),
  /**
   * 5-5 계정 삭제. 기기는 처음 방문 상태로 돌아가야 해(ACCT_008) 익명 ID를 새로 만들고 기기 목표와 온보딩 완료
   * 기록도 지운다
   */
  withdraw: (queryClient: QueryClient) =>
    mutationOptions({
      // 실패하면 계정 삭제 화면이 「계정을 삭제하지 못했어요」를 보인다
      meta: { notifyError: false },
      mutationFn: () => deleteUser(api),
      // 삭제한 뒤의 이벤트는 익명 ID를 바꾼 다음 보내 지운 계정 · 이전 기기 번호를 싣지 않는다(세션 ID는 바뀌지 않아 같다).
      // 이 기기를 정리하다 실패해도 서버에서는 지워졌으므로 성공으로 남긴다
      onSuccess: async () => {
        clearDeviceGoal();
        forgetOnboardingCompleted();
        forgetVisit();
        await endSession(queryClient).finally(() => logAccountDelete(true));
      },
      onError: async (error) => {
        if (!isSessionGone(error)) {
          // onSuccess에서 난 오류도 여기로 온다. 서버 요청이 실패했을 때만 센다
          if (error instanceof ApiError) logAccountDelete(false);
          return;
        }
        // 계정이 이미 없거나 세션이 끝나 서버에서 지우지 못했어도 사용자는 탈퇴를 골랐다. 이 기기는 처음
        // 방문 상태로 돌린다
        clearDeviceGoal();
        forgetOnboardingCompleted();
        forgetVisit();
        await endSession(queryClient);
        logAccountDelete(false);
      },
    }),
};

function logAccountDelete(success: boolean) {
  logEvent("account_delete", { screen: "5-5", props: { success } });
}

export function useLogin() {
  return useMutation(authMutations.login(useQueryClient()));
}

/** onSignedUp은 화면을 떠난 뒤 응답이 와도 부른다(이벤트 기록용) */
export function useSignup(
  onSignedUp?: (result: SignedIn, input: SignupInput) => void,
) {
  return useMutation(authMutations.signup(useQueryClient(), onSignedUp));
}

export function useLogout() {
  return useMutation(authMutations.logout(useQueryClient()));
}

export function useWithdraw() {
  return useMutation(authMutations.withdraw(useQueryClient()));
}
