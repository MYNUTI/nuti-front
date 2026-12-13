import { PageLoading } from "@/components/common/page-loading";

// 개인정보 처리방침을 서버에서 받는 동안
export default function Loading() {
  return <PageLoading title="개인정보 처리방침" fallbackHref="/settings" />;
}
