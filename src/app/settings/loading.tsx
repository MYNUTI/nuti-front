import { PageLoading } from "@/components/common/page-loading";

// 5-5 설정을 서버에서 받는 동안. 하위 화면은 각자 뼈대를 둔다
export default function Loading() {
  return <PageLoading title="설정" fallbackHref="/my" />;
}
