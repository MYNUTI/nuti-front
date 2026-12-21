"use client";

import { useQuery } from "@tanstack/react-query";

import { useIsLoggedIn } from "@/lib/auth/session";
import { goalQueries } from "@/lib/goal/queries";

/**
 * 5-2 아래 안내. 로그인하고 「목표 계정 저장」에 동의한 사람은 「이 기기와 계정에」(기능명세 ACCT_002 예외 행 · 【최종】 5-2 메모).
 * 동의 여부는 로그인했을 때만 묻고, 받기 전에는 「이 기기에」로 둔다. 미리보기 `?state=synced`는 늘 「이 기기와 계정에」
 */
export function GoalSaveNote({ previewSynced }: { previewSynced: boolean }) {
  const loggedIn = useIsLoggedIn();
  const mine = useQuery({
    ...goalQueries.mine(),
    enabled: loggedIn && !previewSynced,
  });
  const synced =
    previewSynced || (loggedIn && mine.data?.goalAccountConsented === true);
  return (
    <p className="px-5 pt-4 text-body2 text-text-sub">
      목표는 {synced ? "이 기기와 계정에" : "이 기기에"} 저장돼요.
      <br />
      바꿔도 기록과 즐겨찾기는 지워지지 않아요.
    </p>
  );
}
