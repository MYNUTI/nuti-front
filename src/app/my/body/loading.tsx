import { PageLoading } from "@/components/common/page-loading";

// 5-7 내 몸에 맞추기를 서버에서 받는 동안
export default function Loading() {
  return <PageLoading title="내 몸에 맞추기" fallbackHref="/my" />;
}
