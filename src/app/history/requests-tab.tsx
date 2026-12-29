"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { useMyContributions } from "@/lib/contribution/queries";
import { logEvent } from "@/lib/logging/track";

import { Button } from "@/components/common/button";
import { EmptyState, ErrorState } from "@/components/common/empty-state";
import { LabelLink } from "@/components/common/label-link";
import { SectionHeader } from "@/components/common/section-header";
import { nameWithoutBrand } from "@/components/common/product-card";
import { StatusTag } from "@/components/common/status-tag";
import { Thumb } from "@/components/common/thumb";
import { Toast } from "@/components/common/toast";
import { ProductLink } from "@/components/common/product-link";
import { LoadingText } from "@/components/common/loading-line";

import type { RequestItem } from "./requests";
import {
  describeRequest,
  groupRequests,
  justSentRowId,
  KIND_LABEL,
  requestHref,
  STATUS_TAG,
} from "./requests";
import { toRequestItems } from "./to-requests";

// ⑩ 상태표: 3-6 제품 요청하기 · 3-7x 그대로 보낸 뒤(3-8 「이 사진 그대로 보내기」도 같은 일)
const SENT_MESSAGE = {
  request: "보냈어요. 진행 상황은 여기서 볼 수 있어요.",
  photo:
    "사진을 받았어요. 남은 숫자는 운영팀이 마저 읽고, 분석이 끝나면 기록 › 분석 요청에서 볼 수 있어요.",
} as const;

// 아래 버튼 줄(44) · 그 아래 여백(36) · 하단 탭(57) 위 8(메모). 버튼 줄은 하단 탭 위에 붙어 있다
const TOAST_ABOVE_BUTTONS = "bottom-[calc(145px+var(--safe-bottom))]";

/*
 * 4-3 내 기록 — 분석 요청(【최종】 ⑧ 9306:22632 · 아직 없을 때 22668 · 방금 보냈을 때 22705).
 * 묶음 셋(분석 못 한 요청 · 처리 중 · 완료, 이름 옆 개수, 없는 묶음은 숨김), 줄마다 「브랜드 · 요청 종류」 · 이름 ·
 * 설명 한 줄 · 상태 알약. 분석 못 함 줄 아래 「사진으로 숫자를 읽지 못했어요 · 다시 찍기 ›」(→ 3-7, 사진 기여 API가 없어 숨김).
 * 하단 탭 위에 붙은 「제품 요청하기」(→ 3-6 제품 요청하기) · 「바코드 찍기」(두 그림 모두 같은 자리).
 * - 정보 수정 요청 · 완료한 분석 요청 중 제품을 아는 것 → 3-2, 그 밖은 누르는 곳이 아니다(확인 중 분석 요청 → 3-9는 3-7 연결 때)
 * 목록은 `GET /me/contributions`(내가 직접 보낸 분석 요청 · 정보 수정 요청, 페이지 없음)다. 응답에 브랜드 · 사진이 없다(`to-requests.ts`).
 * - 3-6 제품 요청하기 · 이 사진 그대로 보내기에서 오면(`?sent=`) 상태표 문장을 한 번(제품 요청 「보냈어요…」 · 사진 「사진을 받았어요…」)
 *   (목록이면 버튼 줄 위 8, 빈 상태 · 오류면 공통 자리)
 * - 0건이면 「아직 보낸 요청이 없어요」 + 버튼 + 「영양성분표가 필요한 제품」(0개면 숨김)
 */
export function RequestsTab({
  sent,
  sentId,
  preview,
}: {
  /** 3-6 제품 요청하기(`request`) · 3-7x · 3-8 이 사진 그대로 보내기(`photo`)에서 왔다 */
  sent: "request" | "photo" | null;
  /** 3-6에서 보낸 요청 번호 */
  sentId: string | null;
  /** 미리 보기 주소 값 `?state=empty · error` */
  preview: "empty" | "error" | null;
}) {
  const router = useRouter();
  // 한 번만 띄우고 주소에서 `sent`만 뺀다(새로 고치거나 뒤로 와도 다시 뜨지 않게, 미리 보기 `state`는 남김)
  const [showSent] = useState(sent);
  const [justSentId] = useState(() => justSentRowId(sent, sentId));
  const contributions = useMyContributions();

  useEffect(() => {
    if (!sent) return;
    const params = new URLSearchParams(window.location.search);
    params.delete("sent");
    params.delete("id");
    router.replace(`/history?${params}`, { scroll: false });
  }, [sent, router]);

  // 상태별 줄 수를 알아야 해 목록을 받은 뒤 한 번 남긴다
  const logged = useRef(false);
  const latest = contributions.isFetching ? undefined : contributions.data;
  useEffect(() => {
    if (preview || !latest || logged.current) return;
    logged.current = true;
    const items = toRequestItems(latest);
    const count = (status: RequestItem["status"]) =>
      items.filter((item) => item.status === status).length;
    logEvent("contribution_list_view", {
      screen: "4-3",
      props: {
        analyzing: count("ANALYZING"),
        checking: count("CHECKING"),
        done: count("DONE"),
        rejected: count("REJECTED"),
        failed: count("FAILED"),
      },
    });
  }, [preview, latest]);

  const requests =
    preview === "empty" || !contributions.data
      ? []
      : toRequestItems(contributions.data);
  const state =
    preview === "error"
      ? "error"
      : preview === "empty" || contributions.data
        ? "ok"
        : contributions.isError
          ? "error"
          : "loading";
  const list = state === "ok" && requests.length > 0;
  return (
    <>
      <RequestsBody
        state={state}
        requests={requests}
        justSentId={justSentId}
        // 「영양성분표가 필요한 제품」(`GET /analysis-requests/popular`)은 「찍기」(3-7)에 넘길 제품 ID가 응답에 없고
        // 3-7도 아직 API가 없어 3-7을 연결할 때 잇는다(그동안 0개처럼 숨긴다, API 플랜 「남은 질문」)
        needsLabel={[]}
        onRetry={() => void contributions.refetch()}
      />
      {showSent && (
        <Toast
          message={SENT_MESSAGE[showSent]}
          className={list ? TOAST_ABOVE_BUTTONS : undefined}
        />
      )}
    </>
  );
}

function RequestsBody({
  state,
  requests,
  justSentId,
  needsLabel,
  onRetry,
}: {
  state: "ok" | "error" | "loading";
  requests: RequestItem[];
  /** 방금 보낸 줄(날짜 자리 「방금」) */
  justSentId: string | null;
  needsLabel: {
    id: string;
    brand: string | null;
    name: string;
    image: string | null;
  }[];
  onRetry: () => void;
}) {
  const [now] = useState(() => new Date());

  const buttons = (
    <>
      <Button size="M" asChild>
        <Link href="/contribute/request">제품 요청하기</Link>
      </Button>
      <Button kind="secondary" size="M" asChild>
        <Link href="/scan">바코드 찍기</Link>
      </Button>
    </>
  );

  if (state === "error")
    return (
      <ErrorState
        title="분석 요청을 불러오지 못했어요"
        retryKind="secondary"
        onRetry={onRetry}
      />
    );

  if (state === "loading")
    // 그린 화면이 없어 4-1 · 2-4와 같은 한 줄로 둔다
    return (
      <div className="flex h-12 items-center justify-center pt-5">
        <p role="status" className="text-body2 text-text-sub">
          <LoadingText />
        </p>
      </div>
    );

  if (requests.length === 0)
    return (
      <>
        <EmptyState
          title="아직 보낸 요청이 없어요"
          description={
            "없는 제품을 알려 주면 분석해서\n모두가 볼 수 있게 해요."
          }
          className="pb-6"
          actions={buttons}
        />
        {needsLabel.length > 0 && (
          <section aria-labelledby="needs-label">
            <div aria-hidden className="h-2 bg-bg-band" />
            <SectionHeader
              title={<span id="needs-label">영양성분표가 필요한 제품</span>}
              description="많이 찾았지만 아직 점수가 없어요"
            />
            <ul>
              {needsLabel.map((p, i) => (
                <li key={p.id}>
                  {i > 0 && (
                    <div aria-hidden className="mx-5 h-px bg-line-default" />
                  )}
                  <div className="flex items-center gap-3 px-5 py-3">
                    <Thumb>
                      <Image
                        src={p.image ?? "/common/no-photo.png"}
                        width={128}
                        height={128}
                        sizes="64px"
                        alt=""
                      />
                    </Thumb>
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      {p.brand && (
                        <span className="truncate text-body2 text-text-sub">
                          {p.brand}
                        </span>
                      )}
                      <span className="line-clamp-2 text-body1-medium wrap-anywhere break-keep text-text-strong">
                        {nameWithoutBrand(p.name, p.brand)}
                      </span>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1.5">
                      <StatusTag status="noScore" />
                      <Button kind="tertiary" size="S" asChild>
                        <LabelLink href={`/contribute/label?product=${p.id}`}>
                          찍기
                          <span className="sr-only">
                            ({nameWithoutBrand(p.name, p.brand)} 영양성분표)
                          </span>
                        </LabelLink>
                      </Button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}
      </>
    );

  return (
    <>
      {groupRequests(requests).map((group) => (
        <section key={group.key} aria-labelledby={`requests-${group.key}`}>
          <div aria-hidden className="h-2 bg-bg-band" />
          <h2
            id={`requests-${group.key}`}
            className="flex items-center gap-1.5 px-5 pt-5 pb-1"
          >
            <span className="text-body1-bold text-text-strong">
              {group.title}
            </span>
            <span className="text-body2-medium text-text-sub">
              {group.items.length}
              <span className="sr-only">개</span>
            </span>
          </h2>
          <ul>
            {group.items.map((request, i) => (
              <li key={request.id}>
                {i > 0 && (
                  <div aria-hidden className="mx-5 h-px bg-line-default" />
                )}
                <RequestRow
                  request={request}
                  now={now}
                  justSent={request.id === justSentId}
                />
                {/* 분석 못 함 줄 아래 「사진으로 숫자를 읽지 못했어요 · 다시 찍기 ›」(→ 3-7)는 사진 기여 API가 없어
                    분석 못 한 까닭이 사진이 아니라 숨긴다(3-7 연결 때, API 플랜 「남은 질문」) */}
              </li>
            ))}
          </ul>
        </section>
      ))}
      <div className="min-h-2 flex-1" />
      <div className="sticky bottom-[calc(57px+var(--safe-bottom))] flex gap-2 bg-bg-page px-5 pt-2 pb-9 *:flex-1">
        {buttons}
      </div>
    </>
  );
}

function RequestRow({
  request,
  now,
  justSent,
}: {
  request: RequestItem;
  now: Date;
  justSent: boolean;
}) {
  const href = requestHref(request);
  const body = (
    <>
      <Thumb>
        <Image
          src={request.image ?? "/common/no-photo.png"}
          width={128}
          height={128}
          sizes="64px"
          alt=""
        />
      </Thumb>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        {/* 브랜드가 길면 브랜드만 줄이고 요청 종류는 남긴다 */}
        <span className="flex text-body2 text-text-sub">
          {request.brand && <span className="truncate">{request.brand}</span>}
          <span className="shrink-0 whitespace-pre">
            {request.brand && " · "}
            {KIND_LABEL[request.kind]}
          </span>
        </span>
        <span className="line-clamp-2 text-body1-medium wrap-anywhere break-keep text-text-strong">
          {nameWithoutBrand(request.name, request.brand)}
        </span>
        <span className="text-body2 text-text-sub">
          {describeRequest(request, now, justSent)}
        </span>
      </span>
      <StatusTag status={STATUS_TAG[request.status]} className="shrink-0" />
    </>
  );
  const rowClass = "flex items-center gap-3 px-5 py-3";
  return href ? (
    <ProductLink href={href} className={rowClass}>
      {body}
    </ProductLink>
  ) : (
    <div className={rowClass}>{body}</div>
  );
}
