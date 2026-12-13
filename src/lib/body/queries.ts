import {
  mutationOptions,
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { fetchBodyProfile, putBodyProfile } from "@/lib/body/api";
import { invalidateBodyDependents } from "@/lib/body/invalidate";
import { bodyKeys } from "@/lib/body/keys";
import type { BodySaveInput } from "@/lib/body/types";

export const bodyQueries = {
  /** 로그인하고 몸 정보에 동의했을 때만 부른다(아니면 401 · 403) */
  mine: () =>
    queryOptions({
      queryKey: bodyKeys.mine(),
      queryFn: ({ signal }) => fetchBodyProfile(api, signal),
    }),
};

export function useBodyProfile({ enabled = true } = {}) {
  return useQuery({ ...bodyQueries.mine(), enabled });
}

export const bodyMutations = {
  /** 5-7b 「…기준으로 보기」 · 5-7(가입 중) 「저장하고 시작하기」. 응답으로 내 몸 정보를 바꾸고 점수를 담은 조회를 다시 부른다 */
  save: (queryClient: QueryClient) =>
    mutationOptions({
      mutationFn: (input: BodySaveInput) => putBodyProfile(api, input),
      onSuccess: (profile) => {
        queryClient.setQueryData(bodyKeys.mine(), profile);
        return invalidateBodyDependents(queryClient);
      },
    }),
};

export function useSaveBodyProfile() {
  return useMutation(bodyMutations.save(useQueryClient()));
}
