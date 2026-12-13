import type { Metadata } from "next";

import { BodyFromAccount } from "./body-from-account";
import type { BodyMode } from "./body-screen";

export const metadata: Metadata = { title: "내 몸에 맞추기" };

function toPreviewMode(state: unknown): BodyMode | null {
  if (state === "login") return "consent";
  if (state === "consented") return "input";
  if (state === "saved") return "saved";
  return null;
}

/*
 * 5-7 내 몸에 맞추기 · 5-7b 계산 결과 · 5-7c 지우기 확인(【최종】). 홈 「AI 영양 진단」 배너, 5-1 「내 몸에 맞추기」 줄, 5-6b 「내 몸에 맞추기」,
 * 5-6c 「다음」(몸 정보에 동의했을 때 · `?signup=1`)에서 온다. 모양은 계정 상태로 정한다(`BodyFromAccount`).
 */
export default async function Page({ searchParams }: PageProps<"/my/body">) {
  /*
   * 가입 중은 `?signup=1`(5-6c가 보낸다). 미리보기 주소 값(토큰이 없을 때만):
   *   ?state=login 로그인 후 동의 전 · ?state=consented 동의한 뒤 처음 입력 · ?state=saved 이미 맞췄을 때
   * `?step=result`는 5-7b 계산 결과. 「계산하기」가 붙이고, 계산한 값이 화면 안에 없으면(새로 고침 등) 입력으로 돌아간다
   */
  const { state, signup, step } = await searchParams;
  return (
    <BodyFromAccount
      previewMode={toPreviewMode(state)}
      signup={signup === "1"}
      step={step === "result" ? "result" : undefined}
    />
  );
}
