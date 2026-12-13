import { PageLoading } from "@/components/common/page-loading";

// 5-2 목표 바꾸기를 서버에서 받는 동안
export default function Loading() {
  return <PageLoading title="목표 바꾸기" fallbackHref="/my" />;
}
