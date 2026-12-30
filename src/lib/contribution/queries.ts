import {
  mutationOptions,
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import {
  fetchMyContributions,
  postAnalysisRequest,
  postProductReport,
} from "@/lib/contribution/api";
import type {
  AnalysisRequestInput,
  ReportInput,
} from "@/lib/contribution/types";
import { meKeys } from "@/lib/me/keys";

// 성공 후 다시 불러올 조회는 API 작업 플랜 「기능 → 엔드포인트 매핑」을 따른다

export const contributionQueries = {
  /** 4-3 분석 요청 탭. 내 기여는 `meKeys` 아래라 로그인 · 로그아웃 때 함께 다시 부른다 */
  mine: () =>
    queryOptions({
      queryKey: meKeys.contributions(),
      queryFn: ({ signal }) => fetchMyContributions(api, signal),
    }),
};

export function useMyContributions() {
  return useQuery(contributionQueries.mine());
}

export const contributionMutations = {
  /** onSent는 화면을 떠난 뒤 응답이 와도 부른다(이벤트 기록용. `mutate`에 넘긴 콜백은 떠나면 불리지 않는다) */
  requestAnalysis: (queryClient: QueryClient, onSent?: () => void) =>
    mutationOptions({
      mutationFn: (input: AnalysisRequestInput) =>
        postAnalysisRequest(api, input),
      // 3-6 제품 요청하기가 실패 문장을 폼 안에 보인다
      meta: { notifyError: false },
      // 기본값이면 오프라인에서 실패하지 않고 멈춰, 실패 문장도 적은 내용 남기기도 동작하지 않는다
      networkMode: "always",
      // 마이는 내가 접수한 분석 요청 수를, 4-3은 내가 보낸 요청을 보여 준다
      onSuccess: () => {
        onSent?.();
        return Promise.all([
          queryClient.invalidateQueries({ queryKey: meKeys.summary() }),
          queryClient.invalidateQueries({ queryKey: meKeys.contributions() }),
        ]);
      },
    }),
  /** 4-3은 내가 보낸 제보를 보여 준다(마이 요약은 제보 수를 보여 주지 않는다) */
  reportProduct: (
    queryClient: QueryClient,
    onSent?: (input: ReportInput) => void,
  ) =>
    mutationOptions({
      mutationFn: (input: ReportInput) => postProductReport(api, input),
      // 정보가 틀렸어요 시트가 실패 문장을 시트 안에 보인다
      meta: { notifyError: false },
      onSuccess: (_result, input) => {
        onSent?.(input);
        return queryClient.invalidateQueries({
          queryKey: meKeys.contributions(),
        });
      },
    }),
};

export function useRequestAnalysis(onSent?: () => void) {
  return useMutation(
    contributionMutations.requestAnalysis(useQueryClient(), onSent),
  );
}

export function useReportProduct(onSent?: (input: ReportInput) => void) {
  return useMutation(
    contributionMutations.reportProduct(useQueryClient(), onSent),
  );
}
