"use client";

import { useSignedInOrLeave } from "../use-signed-in";
import { DoneScreen } from "./done-screen";
import { toDoneView } from "./to-done";

/** 콜백 · 5-6이 이 탭에 둔 로그인 결과로 5-6b를 그린다. 결과가 없으면 5-1 마이로 보낸다 */
export function DoneFromSession({ fromBody }: { fromBody: boolean }) {
  const result = useSignedInOrLeave(() => true);
  if (!result) return null;
  return <DoneScreen {...toDoneView(result)} fromBody={fromBody} />;
}
