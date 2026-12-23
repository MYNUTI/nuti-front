import type { Metadata } from "next";

import { BackButton } from "@/components/common/back-button";
import { TopBar } from "@/components/common/top-bar";

import { AgreeForm } from "./agree-form";

export const metadata: Metadata = { title: "가입 동의" };

/*
 * 5-6 가입 동의(【최종】). 5-6a에서 처음 가입하는 계정으로 로그인한 뒤 온다. 뒤로(‹)는 5-6a.
 */
export default async function Page({
  searchParams,
}: PageProps<"/login/agree">) {
  /*
   * 가입 토큰은 콜백이 이 탭에 둔다(`readPendingSignup`). 미리보기 주소 값:
   *   ?state=failed — 가입 처리가 실패했을 때(체크는 그대로, 문장만)
   */
  const { state } = await searchParams;
  return (
    <div className="flex min-h-dvh flex-col bg-bg-page pt-safe">
      <TopBar left={<BackButton fallbackHref="/login" />} />
      <AgreeForm failed={state === "failed"} />
    </div>
  );
}
