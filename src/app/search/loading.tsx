import { PageLoading } from "@/components/common/page-loading";

// 2-3 검색을 서버에서 받는 동안
export default function Loading() {
  return <PageLoading status="line" fallbackHref="/home" />;
}
