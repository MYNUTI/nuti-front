import { PageLoading } from "@/components/common/page-loading";

// 5-1 내 정보를 서버에서 받는 동안(공통 뼈대). 하위 화면은 각자 뼈대를 둔다
export default function Loading() {
  return <PageLoading root title="내 정보" nav="none" tabBar />;
}
