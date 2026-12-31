import { BackButton } from "@/components/common/back-button";
import { PageLoading } from "@/components/common/page-loading";
import { TopBar } from "@/components/common/top-bar";

// 2-3 검색을 서버에서 받는 동안. ‹가 화면이 뜰 때 움직이지 않게 위 줄 높이를 `SearchScreen`과 맞춘다
export default function Loading() {
  return (
    <PageLoading
      status="line"
      header={
        <TopBar
          className="h-16 pt-3"
          left={<BackButton fallbackHref="/home" />}
        />
      }
    />
  );
}
