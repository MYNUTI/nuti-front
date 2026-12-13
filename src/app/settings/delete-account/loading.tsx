import { PageLoading } from "@/components/common/page-loading";

// 5-5 계정 삭제를 서버에서 받는 동안
export default function Loading() {
  return <PageLoading title="계정 삭제" fallbackHref="/settings" />;
}
