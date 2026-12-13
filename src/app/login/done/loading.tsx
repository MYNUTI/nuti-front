import { PageLoading } from "@/components/common/page-loading";

// 5-6b 연결 완료를 서버에서 받는 동안(뒤로 가는 버튼이 없는 화면)
export default function Loading() {
  return <PageLoading nav="none" />;
}
