import type { Metadata } from "next";

import type { LoginProvider } from "@/app/my/_fixtures";

import { FIXTURE_DONE } from "./_fixtures";
import { DoneFromSession } from "./done-from-session";
import { DoneScreen, type DoneState } from "./done-screen";

export const metadata: Metadata = { title: "연결 완료" };

const PROVIDERS: LoginProvider[] = ["kakao", "naver", "google"];
const PREVIEW_STATES: DoneState[] = [
  "moved",
  "returning",
  "empty",
  "move-failed",
];

/*
 * 5-6b 연결 완료(【최종】). 가입이나 로그인이 끝났을 때 온다(5-6c 「다음」, 5-7(가입 중) 「저장하고 시작하기」 · 「나중에 할게요」,
 * 5-6a에서 이미 가입한 계정으로 로그인). 뒤로 가는 버튼은 없다. 내용은 이 탭에 둔 로그인 결과로 그린다(`DoneFromSession`).
 */
export default async function Page({ searchParams }: PageProps<"/login/done">) {
  /*
   * 주소 값
   *   ?from=body — 5-7 「가입하고 맞추기」로 시작한 가입인데 몸 정보를 넣지 않았을 때(동의 안 켬 · 나중에 할게요).
   *                아래 주 버튼이 「내 몸에 맞추기」(→ 5-7)가 된다
   * 미리보기: ?state=moved|returning|empty|move-failed(&provider=kakao|naver|google) — 임시 데이터로 그 상태를 그린다
   */
  const { provider, from, state } = await searchParams;
  const preview = PREVIEW_STATES.find((s) => s === state);
  if (!preview) return <DoneFromSession fromBody={from === "body"} />;

  return (
    <DoneScreen
      provider={PROVIDERS.find((p) => p === provider) ?? "kakao"}
      nickname={FIXTURE_DONE.nickname}
      maskedEmail={FIXTURE_DONE.maskedEmail}
      records={FIXTURE_DONE.records}
      state={preview}
      fromBody={from === "body"}
      preview
    />
  );
}
