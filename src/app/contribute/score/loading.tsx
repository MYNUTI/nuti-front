import { PageLoading } from "@/components/common/page-loading";

// 3-9 점수 확인을 서버에서 받는 동안(제목 없이 ✕만 있는 화면)
export default function Loading() {
  return <PageLoading nav="close" />;
}
