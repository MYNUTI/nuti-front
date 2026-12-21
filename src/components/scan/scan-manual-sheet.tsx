"use client";

import { useId, useRef, useState } from "react";

import { BottomCta } from "@/components/common/bottom-cta";
import { Button } from "@/components/common/button";
import { BottomSheet } from "@/components/common/sheet";
import { TextField } from "@/components/common/text-field";
import { logScanEvent } from "@/lib/logging/track";
import { checkManualGtin, toGtin14 } from "@/lib/scan/gtin";
import type { Gtin } from "@/lib/scan/types";

/**
 * 3-1 스캔(숫자로 입력). 카메라 위 바텀시트에서 바코드 아래 번호를 받는다.
 *
 * 디자인 메모 · 기능명세 SCAN_003: 체크 숫자가 틀림 · 8 · 13자리가 아님 · 비어 있음이면 조회하지 않고 입력칸 오류 +
 * 도움말 자리에 문장, 입력값은 그대로 두고 「찾기」는 회색으로 막지 않는다(`checkManualGtin`).
 * 화면에서 거른 체크섬 오류는 스캔 실패 로그를 남긴다(API 플랜 12-18).
 * 숫자 외 문자는 입력 즉시 버려서 하이픈이 섞인 번호를 붙여넣어도 받는다.
 */
export function ScanManualSheet({
  open,
  onOpenChange,
  onSubmit,
  surface = "3-1",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (gtin: Gtin) => void;
  /** 스캔 실패 로그의 화면 코드(이 시트를 연 화면) */
  surface?: string;
}) {
  const formId = useId();
  // 예전 폼처럼 열자마자 입력칸에 초점을 둔다. iOS는 사용자가 직접 누르지 않으면 키보드를 띄우지 않을 수 있다
  const inputRef = useRef<HTMLInputElement>(null);
  const [digits, setDigits] = useState("");
  const [mismatch, setMismatch] = useState(false);

  return (
    <BottomSheet
      open={open}
      onOpenChange={(next) => {
        // 닫으면 다음에 열 때 빈 칸으로 시작한다
        if (!next) {
          setDigits("");
          setMismatch(false);
        }
        onOpenChange(next);
      }}
      title="바코드 번호로 찾기"
      initialFocus={inputRef}
      footer={
        <BottomCta>
          <Button type="submit" form={formId} className="flex-1">
            찾기
          </Button>
        </BottomCta>
      }
    >
      <form
        id={formId}
        onSubmit={(event) => {
          event.preventDefault();
          const check = checkManualGtin(digits);
          if (check !== "valid") {
            setMismatch(true);
            if (check === "checksum-mismatch")
              logScanEvent({
                result: "CHECKSUM_FAIL",
                // 카메라 · 사진 경로와 같은 14자리로 남긴다
                barcode: toGtin14(digits),
                surface,
              });
            // 「찾기」 버튼을 눌렀을 때 칸으로 돌려 오류 문장을 읽게 한다(칸에서 「이동」으로 보내면 이미 칸이라 다시 읽히지 않는다 — UI 남은 질문 45)
            inputRef.current?.focus();
            return;
          }
          onSubmit(toGtin14(digits));
          setDigits("");
        }}
      >
        <TextField
          ref={inputRef}
          label="바코드 아래 번호"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={digits}
          onChange={(event) => {
            setDigits(event.target.value.replace(/\D/g, "").slice(0, 14));
            setMismatch(false);
          }}
          status={mismatch ? "error" : undefined}
          message={
            mismatch
              ? "숫자가 맞지 않아요. 바코드 아래 숫자를 다시 확인해 주세요."
              : "8자리 또는 13자리예요"
          }
        />
      </form>
    </BottomSheet>
  );
}
