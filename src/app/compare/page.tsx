import type { Metadata } from "next";
import Link from "next/link";

import { BackButton } from "@/components/common/back-button";
import { TopBar, TopBarButton } from "@/components/common/top-bar";
import { IconSearch } from "@/components/icons";
import { readServerDeviceGoal } from "@/lib/goal/device.server";

import { CompareTable } from "./compare-table";

export const metadata: Metadata = { title: "제품 비교" };

/*
 * 3-5 제품 비교. 오는 곳: 비교함 바 「비교하기」(3-2 · 3-4), 홈 「비교하기」, 스캔 시트 비교함 줄.
 * 비교함은 브라우저 저장소라 표는 클라이언트에서 `GET /products/compare`로 그린다. 뒤로 → 이전 화면, 검색 → 2-3.
 */
export default async function ComparePage() {
  return (
    // 화면 높이에 맞춘다. 표가 넘치면 표 안에서 세로로도 내려 보고 제품 이름 줄은 위에 남는다(CompareTable)
    <div className="flex h-dvh flex-col bg-bg-page pt-safe pb-safe">
      <TopBar
        title="제품 비교"
        left={<BackButton fallbackHref="/home" />}
        right={
          <TopBarButton asChild aria-label="검색">
            <Link href="/search">
              <IconSearch />
            </Link>
          </TopBarButton>
        }
      />
      <CompareTable
        serverGoal={(await readServerDeviceGoal()) ?? "WEIGHT_LOSS"}
      />
    </div>
  );
}
