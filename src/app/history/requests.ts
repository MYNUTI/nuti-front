/*
 * 4-3 내 기록(분석 요청)의 묶음 · 줄 설명 · 이동할 곳(【최종】 4-3 메모). 화면과 떼어 테스트한다.
 * 서버 상태: 분석 요청은 분석 중 · 확인 중 · 완료 · 분석 못 함, 정보 수정 요청은 확인 중 · 완료 · 반영하지 않음.
 */
import type { Status } from "@/components/common/status-tag";

import { seoulDay } from "./history-days";

export type RequestKind = "analysis" | "correction";
export type RequestStatus =
  "ANALYZING" | "CHECKING" | "DONE" | "FAILED" | "REJECTED";

export type RequestItem = {
  id: string;
  kind: RequestKind;
  status: RequestStatus;
  brand: string | null;
  name: string;
  image: string | null;
  sentAt: string;
  /**
   * 분석 요청을 어떻게 보냈나. 이름 · 검색어로 보냈으면 「이름으로 요청」, 그 밖(바코드 · 성분 보강)은 날짜만.
   * 그림의 「영양성분표 사진」은 사진 기여 API가 없어 아직 없다(3-7 연결 때)
   */
  via: "name" | "other";
  /** 결과를 볼 제품(3-2). 서버가 제품을 알려 준 요청(성분 보강 · 정보 수정)만 있다 */
  productId: string | null;
};

export const KIND_LABEL: Record<RequestKind, string> = {
  analysis: "분석 요청",
  correction: "정보 수정 요청",
};

export const STATUS_TAG: Record<RequestStatus, Status> = {
  ANALYZING: "analyzing",
  CHECKING: "checking",
  DONE: "complete",
  // 메모: 반영하지 않은 정보 수정 요청은 「완료」 묶음
  REJECTED: "complete",
  FAILED: "failed",
};

const GROUPS = [
  { key: "failed", title: "분석 못 한 요청", statuses: ["FAILED"] },
  { key: "processing", title: "처리 중", statuses: ["ANALYZING", "CHECKING"] },
  { key: "done", title: "완료", statuses: ["DONE", "REJECTED"] },
] as const satisfies readonly {
  key: string;
  title: string;
  statuses: readonly RequestStatus[];
}[];

/** 세 묶음(이 순서), 묶음 안은 보낸 시각이 최신인 것부터. 요청이 없는 묶음은 뺀다 */
export function groupRequests(requests: readonly RequestItem[]) {
  return GROUPS.map((group) => ({
    key: group.key,
    title: group.title,
    items: requests
      .filter((r) => (group.statuses as readonly string[]).includes(r.status))
      .toSorted((a, b) => b.sentAt.localeCompare(a.sentAt)),
  })).filter((group) => group.items.length > 0);
}

function monthDay(at: string, now: Date) {
  const day = seoulDay(at);
  const [year, month, date] = day.split("-").map(Number);
  const sameYear = day.slice(0, 4) === seoulDay(now).slice(0, 4);
  return `${sameYear ? "" : `${year}년 `}${month}월 ${date}일`;
}

/**
 * 줄 설명 한 줄. 방금 보낸 줄은 날짜 자리에 「방금」(기능명세 CTRB_006 · 【최종】 4-3(방금 보냈을 때) 22705)
 */
export function describeRequest(
  request: RequestItem,
  now: Date,
  justSent = false,
) {
  const date = justSent ? "방금" : monthDay(request.sentAt, now);
  const sent = justSent ? "방금 보냈어요" : `${date}에 보냈어요`;
  if (request.kind === "correction") {
    if (request.status === "DONE") return "영양성분 값을 고쳤어요";
    if (request.status === "REJECTED")
      return "확인해 보니 지금 정보가 맞았어요.";
    return sent;
  }
  if (request.status === "DONE") return "점수가 나왔어요";
  // 확인 중(`REVIEWING`)은 운영자가 확인하는 단계라 분석 중과 같게 보낸 방법 · 날짜를 보인다
  return request.via === "name" ? `이름으로 요청, ${date}` : sent;
}

/**
 * 줄을 누르면 갈 곳. null이면 누르는 곳이 아니다(분석 중 · 분석 못 함 · 아직 점수가 없는 분석 요청 · 갈 제품을 모름).
 * 확인 중 분석 요청을 3-9(내가 찍은 값으로 낸 점수)로 보내던 것은 사진 기여 API가 생기면 다시 잇는다
 */
export function requestHref(request: RequestItem) {
  if (request.status === "ANALYZING" || request.status === "FAILED")
    return null;
  if (request.kind === "analysis" && request.status !== "DONE") return null;
  return request.productId
    ? `/product/${encodeURIComponent(request.productId)}`
    : null;
}

/**
 * 「방금」을 붙일 줄(4-3 방금 보냈을 때). 3-6 제품 요청은 응답의 요청 번호를 `?id=`로 넘겨 그 줄만 짚는다(맨 위 줄로
 * 추정하면 옛 캐시 · 이미 받은 요청 · 사진 보내기에서 다른 줄에 붙는다). 사진 보내기(`photo`)는 아직 서버에 남지 않아 없다
 */
export function justSentRowId(
  sent: "request" | "photo" | null,
  sentId: string | null,
): string | null {
  return sent === "request" && sentId ? `request-${sentId}` : null;
}
