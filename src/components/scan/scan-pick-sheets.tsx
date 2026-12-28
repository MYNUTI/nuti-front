"use client";

import Image from "next/image";

import { Button } from "@/components/common/button";
import { BottomSheet } from "@/components/common/sheet";
import { StatusTag } from "@/components/common/status-tag";
import { Thumb } from "@/components/common/thumb";
import type { KnownName, ProductCandidate } from "@/lib/product/types";
import { isRemoteImage } from "@/lib/utils";

/*
 * 3-1 스캔 위 후보 시트 둘. 후보 응답에는 점수 · 대표 성분이 없어(백엔드 `ScanResultResponse.Candidate`) 【최종】 그림의 점수 링 ·
 * 「100g당 당류 4.3g」 줄은 비워 두고, 점수가 없는 후보만 「점수 없음」을 붙인다(UI 플랜 「남은 질문」 — 백엔드에 요청).
 * ✕ · 덮개 · 끌어 내리면 3-1 스캔으로 돌아간다(메모)
 */

/** 3-1 스캔(이 제품인가요?, 【최종】 9306:11690). 후보 줄 1개는 누르는 곳이 아니다 */
export function ScanConfirmSheet({
  barcode,
  knownName,
  candidate,
  busy,
  onYes,
  onNo,
  onClose,
}: {
  barcode: string;
  knownName: KnownName;
  candidate: ProductCandidate;
  /** 「맞아요」를 보내는 중 */
  busy: boolean;
  onYes: () => void;
  onNo: () => void;
  onClose: () => void;
}) {
  return (
    <BottomSheet
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title="이 제품인가요?"
      description={`바코드에 등록된 이름: ${knownName.name}`}
    >
      <p className="text-body2 text-text-sub">바코드 {barcode}</p>
      <div className="py-4">
        <CandidateLine candidate={candidate} />
      </div>
      <div className="flex gap-2">
        <Button
          type="button"
          kind="secondary"
          className="flex-1"
          onClick={onNo}
        >
          아니에요, 직접 찾기
        </Button>
        <Button
          type="button"
          className="flex-1"
          aria-disabled={busy}
          onClick={() => {
            if (!busy) onYes();
          }}
        >
          맞아요
        </Button>
      </div>
    </BottomSheet>
  );
}

/** 3-1 스캔(바코드에 제품이 여러 개일 때, 【최종】 9306:11642). 줄을 누르면 그 제품 결과 */
export function ScanMultipleSheet({
  barcode,
  candidates,
  onPick,
  onRequest,
  onClose,
}: {
  barcode: string;
  candidates: ProductCandidate[];
  onPick: (candidate: ProductCandidate) => void;
  /** 「목록에 없어요, 제품 요청하기」 → 3-6 제품 요청하기 */
  onRequest: () => void;
  onClose: () => void;
}) {
  return (
    <BottomSheet
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={`이 바코드에 제품이 ${candidates.length}개 있어요`}
      description="포장 앞면과 같은 제품을 골라 주세요."
    >
      <p className="text-body2 text-text-sub">바코드 {barcode}</p>
      <ul className="-mx-5 py-2">
        {candidates.map((candidate) => (
          <li key={candidate.id}>
            <button
              type="button"
              onClick={() => onPick(candidate)}
              className="flex w-full px-5 py-2 text-left"
            >
              <CandidateLine candidate={candidate} />
            </button>
          </li>
        ))}
      </ul>
      <div className="flex justify-center">
        <Button type="button" kind="text" size="M" onClick={onRequest}>
          목록에 없어요, 제품 요청하기
        </Button>
      </div>
    </BottomSheet>
  );
}

function CandidateLine({ candidate }: { candidate: ProductCandidate }) {
  return (
    <span className="flex w-full items-center gap-3">
      <Thumb>
        <Image
          src={candidate.imageUrl ?? "/common/no-photo.png"}
          unoptimized={
            candidate.imageUrl !== null && isRemoteImage(candidate.imageUrl)
          }
          width={64}
          height={64}
          sizes="64px"
          alt=""
        />
      </Thumb>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        {candidate.brandLine && (
          <span className="truncate text-body2 text-text-sub">
            {candidate.brandLine}
          </span>
        )}
        <span className="line-clamp-2 text-body1-medium wrap-anywhere break-keep text-text-strong">
          {candidate.name}
        </span>
      </span>
      {/* 기능명세 SCAN_008: 목록 속 제품이 등급 없음이면 「점수 없음」 배지 */}
      {candidate.state === "NO_SCORE" && <StatusTag status="noScore" />}
    </span>
  );
}
