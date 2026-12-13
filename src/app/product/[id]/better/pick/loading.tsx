import { PageLoading } from "@/components/common/page-loading";

// 3-4 비교할 제품 고르기를 서버에서 받는 동안
export default function Loading() {
  return <PageLoading title="더 맞는 제품" status="line" />;
}
