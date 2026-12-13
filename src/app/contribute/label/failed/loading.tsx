import { PageLoading } from "@/components/common/page-loading";

// 3-7 다 읽지 못했을 때를 서버에서 받는 동안
export default function Loading() {
  return <PageLoading fallbackHref="/contribute/label" />;
}
