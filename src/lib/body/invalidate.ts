import type { QueryClient } from "@tanstack/react-query";
import { historyKeys } from "@/lib/history/keys";
import { onboardingKeys } from "@/lib/onboarding/keys";
import { productKeys } from "@/lib/product/keys";
import { rankingKeys } from "@/lib/ranking/keys";
import { savedKeys } from "@/lib/saved/keys";
import { searchKeys } from "@/lib/search/keys";

/**
 * 칼로리 구간이 바뀐 뒤(몸 정보 저장 · 몸 정보 동의 켜기 · 철회). 서버가 감량 점수를 계정의 구간으로 계산해 점수를 담은
 * 조회(상품 · 검색 · 저장 · 기록 · 랭킹)와 동의 상태를 담은 bootstrap을 다시 부른다. 철회한 민감정보로 계산한 점수가
 * 남지 않게 하려는 것이기도 하다. 열려 있는 상세는 조회수가 1 오른다
 */
export function invalidateBodyDependents(queryClient: QueryClient) {
  return Promise.all(
    [
      onboardingKeys.bootstrap(),
      productKeys.all,
      searchKeys.results(),
      savedKeys.all,
      historyKeys.all,
      rankingKeys.lists(),
      rankingKeys.overviews(),
      rankingKeys.leadersAll(),
    ].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
  );
}
