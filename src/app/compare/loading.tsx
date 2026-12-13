import { PageLoading } from "@/components/common/page-loading";

// 3-5 제품 비교를 서버에서 받는 동안
export default function Loading() {
  return <PageLoading title="제품 비교" status="line" fallbackHref="/home" />;
}
