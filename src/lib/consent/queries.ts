import {
  mutationOptions,
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { invalidateBodyDependents } from "@/lib/body/invalidate";
import { bodyKeys } from "@/lib/body/keys";
import {
  fetchConsentItems,
  fetchMyConsents,
  putConsent,
} from "@/lib/consent/api";
import { consentItemKeys, consentKeys } from "@/lib/consent/keys";
import type {
  ConsentChangeInput,
  ConsentState,
  OptionalConsentItemCode,
} from "@/lib/consent/types";
import { logEvent } from "@/lib/logging/track";
import { onboardingKeys } from "@/lib/onboarding/keys";

export const consentQueries = {
  /** 5-6 가입 동의 화면의 항목과 지금 약관·처리방침 판 */
  items: () =>
    queryOptions({
      queryKey: consentItemKeys.all(),
      queryFn: ({ signal }) => fetchConsentItems(api, signal),
    }),
  /** 5-5b 동의 관리. 토큰이 없으면 401이라 로그인했을 때만 부른다 */
  mine: () =>
    queryOptions({
      queryKey: consentKeys.mine(),
      queryFn: ({ signal }) => fetchMyConsents(api, signal),
    }),
};

export function useConsentItems() {
  return useQuery(consentQueries.items());
}

export function useMyConsents({ enabled = true } = {}) {
  return useQuery({ ...consentQueries.mine(), enabled });
}

export const consentMutations = {
  /**
   * 선택 동의를 켜거나 철회한다(5-5b). 응답(항목 5개)으로 내 동의를 바꾸고, 동의 상태를 담는 bootstrap을 다시 부른다.
   * 몸 정보는 칼로리 구간이 바뀌어 점수를 담은 조회(상품·검색·저장)도 다시 부른다
   */
  change: (queryClient: QueryClient, screen: string) =>
    mutationOptions({
      mutationFn: ({ item, agreed, documentVersion }: ConsentChangeInput) =>
        putConsent(api, item, {
          agreed,
          documentVersion,
        }),
      onSuccess: (consents, { item, agreed }) => {
        logConsentChange(screen, consents, item, agreed);
        queryClient.setQueryData(consentKeys.mine(), consents);
        // 몸 정보 동의는 칼로리 구간을 바꾼다(철회하면 서버가 몸 정보를 지우고 2,000으로). 저장한 몸 정보도 다시 부른다.
        // 철회하면 몸 정보 조회가 꺼져(동의 전에는 403) 무효화로는 다시 불리지 않고 값이 캐시에 남아 비운다
        if (item === "BODY_PROFILE")
          return Promise.all([
            agreed
              ? queryClient.invalidateQueries({ queryKey: bodyKeys.all })
              : queryClient.resetQueries({ queryKey: bodyKeys.all }),
            invalidateBodyDependents(queryClient),
          ]);
        return queryClient.invalidateQueries({
          queryKey: onboardingKeys.bootstrap(),
        });
      },
    }),
};

function logConsentChange(
  screen: string,
  consents: ConsentState[],
  item: OptionalConsentItemCode,
  agreed: boolean,
) {
  logEvent("consent_change", { screen, props: { item, agreed } });
  if (item !== "BODY_PROFILE") return;
  if (!agreed) {
    // 철회하면 서버가 몸 정보도 지운다
    logEvent("body_profile_clear", { screen });
    return;
  }
  const version = consents.find((s) => s.item === item)?.documentVersion;
  logEvent("body_profile_consent", {
    screen,
    props: version ? { document_version: version } : {},
  });
}

/** screen은 이벤트에 남길 화면 코드 */
export function useChangeConsent(screen: string) {
  return useMutation(consentMutations.change(useQueryClient(), screen));
}
