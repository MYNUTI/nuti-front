import { PageLoading } from "@/components/common/page-loading";

// 5-6 가입 동의를 서버에서 받는 동안
export default function Loading() {
  return <PageLoading fallbackHref="/login" />;
}
