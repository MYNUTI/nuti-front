import { PageLoading } from "@/components/common/page-loading";

// 5-5b 동의 관리를 서버에서 받는 동안
export default function Loading() {
  return <PageLoading title="동의 관리" fallbackHref="/settings" />;
}
