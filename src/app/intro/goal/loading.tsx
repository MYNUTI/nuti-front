import { PageLoading } from "@/components/common/page-loading";

// 1-5 목표 고르기를 서버에서 받는 동안
export default function Loading() {
  return <PageLoading fallbackHref="/intro/by-goal" />;
}
