import { PageLoading } from "@/components/common/page-loading";

// 5-6a 로그인을 서버에서 받는 동안. 하위 화면은 각자 뼈대를 둔다(콜백은 정적이라 뼈대가 필요 없다)
export default function Loading() {
  return <PageLoading nav="close" fallbackHref="/my" />;
}
