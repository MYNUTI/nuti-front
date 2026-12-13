import { PageLoading } from "@/components/common/page-loading";

// 3-7 영양성분표 찍기(카메라, 어두운 화면)를 서버에서 받는 동안. 하위 화면은 각자 뼈대를 둔다
export default function Loading() {
  return <PageLoading tone="dark" nav="close" />;
}
