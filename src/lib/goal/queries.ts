import {
  MutationObserver,
  mutationOptions,
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import { readIdentity } from "@/lib/api/identity";
import { fetchMyGoal, putMyGoal } from "@/lib/goal/api";
import {
  isAccountGoalPending,
  readDeviceGoal,
  saveDeviceGoal,
  setAccountGoalPending,
} from "@/lib/goal/device";
import { invalidateGoalDependents } from "@/lib/goal/invalidate";
import { goalKeys } from "@/lib/goal/keys";
import type { Goal } from "@/lib/goal/types";

export const goalQueries = {
  mine: () =>
    queryOptions({
      queryKey: goalKeys.mine(),
      queryFn: ({ signal }) => fetchMyGoal(api, signal),
    }),
};

/**
 * 계정에 저장한 목표와 「목표 계정 저장」 동의 여부. 화면의 내 목표는 기기 목표(`useDeviceGoal`)다.
 * 비로그인·동의 안 함이면 저장한 값이 없어 대개 WEIGHT_LOSS로 답한다(v3 전 익명 기록에 목표가 있으면 그 값)
 */
export function useMyGoal() {
  return useQuery(goalQueries.mine());
}

/**
 * 로그인하고 「목표 계정 저장」에 동의한 계정이면 목표를 계정에도 저장한다. 계정에 저장했으면 true.
 * 실패해도 기기 목표는 바뀐 채 두고 알리지 않는다. 대신 「계정 저장 대기」를 남겨 다음에 앱을 열거나 로그인할 때 다시
 * 저장하고, 저장했거나 동의하지 않은 계정이면 지운다(ACCT_002 · 12-17 기획). 로그인 전이면 보낼 곳이 없어 표시를 건드리지 않는다.
 * 로그아웃 · 세션 만료 때 지우므로(`endSession`) 다시 보내는 것은 같은 계정으로 앱을 다시 열 때다
 */
async function saveAccountGoal(queryClient: QueryClient, goal: Goal) {
  if (readIdentity().refreshToken === null) return false;
  try {
    const mine = await queryClient.fetchQuery(goalQueries.mine());
    if (!mine.goalAccountConsented) {
      setAccountGoalPending(false);
      return false;
    }
    await putMyGoal(api, { goal });
    setAccountGoalPending(false);
    return true;
  } catch (error) {
    setAccountGoalPending(
      // 저장 도중 세션이 끝났으면(갱신 거절) 다른 계정에 보내지 않게 남기지 않는다. 그사이 동의를 철회했으면 보낼 것이 없다
      readIdentity().refreshToken !== null &&
        !(error instanceof ApiError && error.code === "GOAL_CONSENT_REQUIRED"),
    );
    return false;
  }
}

// 목표 바꾸기와 다시 보내기를 차례로 돌린다. 나란히 돌면 늦게 끝난 쪽이 계정에 남는다
const GOAL_SCOPE = { id: "goal-change" };

/**
 * 「계정 저장 대기」가 남아 있으면 지금 기기 목표를 계정에 다시 저장한다(앱을 열 때 · 로그인할 때). 계정에 저장했으면 true
 */
export function retryAccountGoal(queryClient: QueryClient) {
  return new MutationObserver(queryClient, {
    scope: GOAL_SCOPE,
    meta: { notifyError: false },
    mutationFn: async () => {
      // 목표 바꾸기가 앞에서 저장했으면 이미 지워졌다
      if (!isAccountGoalPending()) return false;
      const goal = readDeviceGoal();
      if (goal === null) {
        setAccountGoalPending(false);
        return false;
      }
      return saveAccountGoal(queryClient, goal);
    },
    onSuccess: (saved) => {
      if (saved) return invalidateGoalDependents(queryClient);
    },
  }).mutate();
}

/**
 * 로그인 뒤 계정에 저장한 목표가 있으면 기기 목표를 그 값으로 맞춘다. 다른 기기에서도 같은 목표로 보게
 * 하려는 것이 계정 저장의 목적이라서다(ONB_009). 다만 「계정 저장 대기」가 남아 있으면 반대로 기기 목표를 계정에
 * 저장한다(ONB_009 로그인 행, 12-17 기획). 표시는 로그아웃 · 세션 만료 때 지워져 대개는 계정 목표를 받는다
 * (토큰만 사라지고 표시가 남은 경우 정도)
 */
export async function applyAccountGoal(queryClient: QueryClient) {
  // 기기 목표가 없으면(쿠키 일부만 지워짐) 보낼 것이 없어 계정 목표를 받는다
  if (isAccountGoalPending() && readDeviceGoal() !== null) {
    await retryAccountGoal(queryClient);
    return;
  }
  const mine = await queryClient.fetchQuery(goalQueries.mine());
  if (mine.goalAccountConsented && mine.appliedAt !== null)
    saveDeviceGoal(mine.goal);
}

export const goalMutations = {
  /**
   * 내 목표를 바꾼다(1-5 · 5-2 · 5-6c). 기기에 바로 저장하고, 동의한 로그인 계정이면 계정에도 저장한다.
   * 점수는 결과가 두 목표를 함께 줘 다시 부르지 않는다. 계정 목표를 보여 주는 조회만 다시 부른다
   */
  change: (queryClient: QueryClient) =>
    mutationOptions({
      // 5-2에서 바꾼 직후 5-1 「되돌리기」처럼 연달아 저장하면 계정 저장(GET → PUT)이 나란히 돌아 늦게 온 PUT이
      // 계정에 남는다. 같은 scope는 차례로 돌아 마지막에 고른 값이 남는다(다시 보내기도 같은 줄)
      scope: GOAL_SCOPE,
      // 기기 목표는 이미 바뀌었고 계정 저장만 실패한 것이라 알리지 않는다(ACCT_002, 「계정 저장 대기」로 다시 보냄)
      meta: { notifyError: false },
      mutationFn: async (goal: Goal) => {
        saveDeviceGoal(goal);
        return saveAccountGoal(queryClient, goal);
      },
      onSuccess: (savedToAccount) => {
        if (savedToAccount) return invalidateGoalDependents(queryClient);
      },
    }),
};

export function useChangeGoal() {
  return useMutation(goalMutations.change(useQueryClient()));
}
