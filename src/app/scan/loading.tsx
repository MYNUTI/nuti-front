import { PageLoading } from "@/components/common/page-loading";

// 3-1 스캔(카메라, 어두운 화면)을 서버에서 받는 동안
export default function Loading() {
  return <PageLoading tone="dark" nav="close" />;
}
