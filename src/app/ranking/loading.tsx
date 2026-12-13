import { PageLoading } from "@/components/common/page-loading";

import { RankingTitleBar } from "./ranking-frame";

// 2-2 랭킹을 서버에서 받는 동안. 제목 줄은 그대로(종류 버튼은 분류를 받은 뒤에 생긴다). 종류별 순위는 각자 뼈대를 둔다
export default function Loading() {
  return (
    <PageLoading
      header={<RankingTitleBar major={null} />}
      status="line-small"
      tabBar
    />
  );
}
