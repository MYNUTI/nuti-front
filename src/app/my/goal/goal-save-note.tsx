"use client";

import { useIsLoggedIn } from "@/lib/auth/session";

/**
 * 5-2 아래 안내. 로그인했으면 「이 기기와 계정에」(기능명세 ACCT_002 예외 행). 미리보기 `?state=synced`는 늘 「이 기기와 계정에」
 */
export function GoalSaveNote({ previewSynced }: { previewSynced: boolean }) {
  const loggedIn = useIsLoggedIn();
  return (
    <p className="px-5 pt-4 text-body2 text-text-sub">
      목표는 {previewSynced || loggedIn ? "이 기기와 계정에" : "이 기기에"}{" "}
      저장돼요.
      <br />
      바꿔도 기록과 즐겨찾기는 지워지지 않아요.
    </p>
  );
}
