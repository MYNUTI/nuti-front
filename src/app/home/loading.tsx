import { PageLoading } from "@/components/common/page-loading";

import { SearchSection } from "./home-sections";

// 2-1 홈을 서버에서 받는 동안. 맨 위 검색칸 · 배너는 데이터가 없어 그대로 둔다
export default function Loading() {
  return <PageLoading header={<SearchSection />} status="line-small" tabBar />;
}
