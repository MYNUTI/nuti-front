"use client";

import { useEffect, useState } from "react";

import { forgetSignupFromBody, isSignupFromBody } from "../signup-origin";
import { useSignedInOrLeave } from "../use-signed-in";
import { DoneScreen } from "./done-screen";
import { toDoneView } from "./to-done";

/**
 * 콜백 · 5-6이 이 탭에 둔 로그인 결과로 5-6b를 그린다. 결과가 없으면 5-1 마이로 보낸다.
 * 5-7 「가입하고 맞추기」로 시작했는지는 주소(`?from=body`) 또는 이 탭의 표시(`signup-origin`)로 정하고, 표시는 그린 뒤 지운다
 */
export function DoneFromSession({ fromBody }: { fromBody: boolean }) {
  const result = useSignedInOrLeave(() => true);
  // 처음 그릴 때 한 번 읽어 고정한다(지운 뒤 다시 그려도 바뀌지 않게)
  const [startedFromBody] = useState(() => fromBody || isSignupFromBody());
  useEffect(() => {
    forgetSignupFromBody();
  }, []);
  if (!result) return null;
  return <DoneScreen {...toDoneView(result)} fromBody={startedFromBody} />;
}
