import { PageLoading } from "@/components/common/page-loading";

// 3-8 읽은 값 확인을 서버에서 받는 동안
export default function Loading() {
  return <PageLoading title="읽은 값 확인" fallbackHref="/contribute/label" />;
}
