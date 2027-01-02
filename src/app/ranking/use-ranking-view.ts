import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

import { entryOf } from "@/lib/logging/entry";
import { logEvent } from "@/lib/logging/track";
import type { RankingCoverage } from "@/lib/ranking/types";

/**
 * 순위를 열었다(`ranking_view`). 목록이 처음 온 뒤(`ready`) 화면마다 한 번 보낸다. 뒤로 · 목표를 바꾸고 돌아온 것은 보내지
 * 않는다 — 들어온 화면이 돌아오기 전 화면으로 남는다. coverage는 중분류 순위에만 있다
 */
export function useRankingView(
  category: string,
  ready: boolean,
  coverage?: RankingCoverage,
) {
  const pathname = usePathname();
  const logged = useRef(false);
  const pct = coverage?.total
    ? Math.round((coverage.analyzed / coverage.total) * 100)
    : undefined;
  useEffect(() => {
    if (!ready || logged.current) return;
    logged.current = true;
    const entry = entryOf(pathname);
    if (entry)
      logEvent("ranking_view", {
        screen: "2-2",
        props: { category, coverage_pct: pct, entry },
      });
  }, [ready, category, pct, pathname]);
}
