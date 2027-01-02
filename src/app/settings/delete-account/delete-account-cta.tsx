"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { clearRequestDraft } from "@/app/contribute/request/request-draft";
import { clearLastChip } from "@/app/ranking/last-chip";
import { clearRecent } from "@/app/search/recent-store";
import { BottomCta } from "@/components/common/bottom-cta";
import { Button } from "@/components/common/button";
import { clearCompare } from "@/components/compare/compare-store";
import { clearPendingGtin } from "@/components/scan/pending-gtin";
import { ApiError } from "@/lib/api/errors";
import { useWithdraw } from "@/lib/auth/queries";
import { useIsLoggedIn } from "@/lib/auth/session";
import { forgetCameraAllowed } from "@/lib/scan/camera-allowed";
import { clearPickFor } from "@/lib/scan/pick";

// 뒤로 가기로 삭제한 계정의 화면에 돌아오지 않게 replace로 간다. 익명 ID를 새로 만들어 홈은 첫 방문 배치가 된다
const DELETED_HREF = "/home?state=deleted";

/*
 * 「계정 삭제하기」 → `DELETE /users/me`(`useWithdraw`: 토큰 · 익명 ID · 기기 목표 · 온보딩 완료 기록 정리) → 2-1 홈 +
 * 「계정을 삭제했어요」. 이 기기는 처음 방문 상태로 돌아가야 해(ACCT_008) 비교함 · 최근 검색어 · 보내지 못한 제품 요청 · 카메라 허용 기억 · 조회하지
 * 못한 바코드 · 이 탭에서 제품을 고르던 바코드 · 마지막에 본 순위 분류도 비운다.
 * 401은 이미 탈퇴한 계정인지 세션만 끝난 것인지 구분할 수 없어(서버는 둘 다 401) 삭제했다고 알리지 않고 5-6a로 보낸다.
 * 이때도 이 기기는 처음 방문 상태로 정리하고(`withdraw`와 같음), 세션 만료면 공통 알림 띠 「다시 로그인해 주세요」가
 * 함께 뜬다. 다시 로그인하면 남아 있는 계정은 다시 삭제할 수 있고, 이미 지워진 계정은 새 가입이 된다.
 * 그 밖의 실패는 이 화면에 남아 아래 문장을 띄운다(공통 알림 띠는 띄우지 않는다).
 * 로그인하지 않았으면 보내지 않는다(토큰 없이 보내면 401 → 기기 기록과의 연결이 끊긴다). 미리보기 표식(`?state=`)이 있으면
 * 삭제 뒤 화면으로 이동만 하고, 없으면(다른 탭에서 로그아웃 · 세션 만료) 5-6a로 보낸다
 */
export function DeleteAccountCta({
  preview,
  previewFailed,
}: {
  /** 미리보기 주소로 연 화면(`?state=login · failed`) */
  preview: boolean;
  previewFailed: boolean;
}) {
  const router = useRouter();
  const signedIn = useIsLoggedIn();
  const withdraw = useWithdraw();
  const [failed, setFailed] = useState(false);

  function remove() {
    if (withdraw.isPending) return;
    if (!signedIn) {
      router.replace(preview ? DELETED_HREF : "/login");
      return;
    }
    setFailed(false);
    const clearDevice = () => {
      clearCompare();
      clearRecent();
      clearRequestDraft();
      forgetCameraAllowed();
      clearPendingGtin();
      clearPickFor();
      clearLastChip();
    };
    // mutate 콜백은 끝나기 전에 화면을 떠나면 불리지 않아 요청 Promise로 받는다. 떠나도 이 기기 값까지 비운다
    withdraw
      .mutateAsync()
      .then(() => {
        clearDevice();
        router.replace(DELETED_HREF);
      })
      .catch((error: unknown) => {
        if (error instanceof ApiError && error.status === 401) {
          clearDevice();
          router.replace("/login");
        } else setFailed(true);
      });
  }

  return (
    <BottomCta
      className="sticky bottom-0"
      note={
        failed || previewFailed ? (
          <span role="alert" className="text-body2 break-keep text-text-danger">
            계정을 삭제하지 못했어요. 다시 시도해 주세요.
          </span>
        ) : undefined
      }
    >
      <Button
        kind="danger"
        className="flex-1"
        // 보내는 동안은 remove가 막는다. disabled로 막으면 키보드 포커스가 빠진다
        aria-disabled={withdraw.isPending}
        onClick={remove}
      >
        계정 삭제하기
      </Button>
    </BottomCta>
  );
}
