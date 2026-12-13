import { PageLoading } from "@/components/common/page-loading";

// 3-4 더 맞는 제품을 서버에서 받는 동안. 고르기 화면은 각자 뼈대를 둔다
export default function Loading() {
  return <PageLoading title="더 맞는 제품" status="line" />;
}
