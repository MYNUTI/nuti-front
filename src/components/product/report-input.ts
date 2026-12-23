import { isRejectedByServer } from "@/lib/api/errors";
import type {
  ReportCreateResult,
  ReportInput,
  ReportType,
} from "@/lib/contribution/types";

/** 정보가 틀렸어요 시트의 항목. 화면 순서대로 */
export const REPORT_REASONS = [
  { key: "other-product", label: "다른 제품이 나와요", type: "WRONG_PRODUCT" },
  {
    key: "name-photo",
    label: "제품 이름이나 사진이 달라요",
    type: "NAME_OR_IMAGE",
  },
  { key: "nutrition", label: "영양성분 값이 포장과 달라요", type: "NUTRITION" },
  { key: "etc", label: "그 밖의 문제", type: "OTHER" },
] as const satisfies readonly {
  key: string;
  label: string;
  type: ReportType;
}[];

export type ReportReasonKey = (typeof REPORT_REASONS)[number]["key"];

/** 고른 항목이 없으면 보내지 않는다(null) */
export function toReportInput({
  productId,
  barcode,
  picked,
  detail,
}: {
  productId: string;
  barcode?: string;
  picked: ReadonlySet<ReportReasonKey>;
  detail: string;
}): ReportInput | null {
  const [first, ...rest] = REPORT_REASONS.filter((r) => picked.has(r.key)).map(
    (r) => r.type,
  );
  if (first === undefined) return null;
  const content = detail.trim();
  return {
    productId,
    reportTypes: [first, ...rest],
    ...(content && { content }),
    ...(barcode && { barcode }),
  };
}

export const REPORT_DETAIL_MAX_LENGTH = 1000;

const NETWORK_FAILED =
  "보내지 못했어요. 인터넷 연결을 확인하고 다시 보내 주세요. 고른 내용은 그대로 있어요.";

/**
 * 보내기 실패 문장(CTRB_008 12-18). 서버가 거절했으면(4xx) 다시 보내도 같아 서버 문구 대신 명세 문장을 보인다 — 없는 제품
 * (404 `PRODUCT_NOT_FOUND`)와 내용 길이(400, 항목 0개는 화면이 먼저 막는다). 명세에 없는 그 밖의 거절은 서버 문구다. 응답이 없거나 서버 오류(5xx)면
 * 다시 보내 볼 수 있어 디자인 문장이다. 시트는 닫지 않고 고른 내용을 둔다
 */
export function reportFailMessage(error: unknown) {
  if (!isRejectedByServer(error)) return NETWORK_FAILED;
  if (error.status === 404)
    return "이 제품을 찾지 못했어요. 목록에서 다시 골라 주세요.";
  if (error.status === 400)
    return `자세한 내용은 ${REPORT_DETAIL_MAX_LENGTH.toLocaleString("ko-KR")}자까지 쓸 수 있어요.`;
  return error.message;
}

/** 고른 항목이 전부 아직 확인 중이면 서버가 새로 만들지 않는다(`duplicate`). 일부만 겹치면 나머지는 접수돼 고맙다고 한다 */
export function reportSentMessage(
  result: Pick<ReportCreateResult, "duplicate">,
) {
  return result.duplicate
    ? "이미 보내 주신 내용이에요. 확인 중이에요."
    : "보내 주셔서 고마워요. 확인 결과는 기록 › 분석 요청에서 볼 수 있어요.";
}
