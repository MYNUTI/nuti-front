import { displayGtin } from "@/components/scan/display-gtin";
import type {
  AnalysisRequestStatus,
  MyContributions,
  ReportStatus,
} from "@/lib/contribution/types";

import type { RequestItem, RequestStatus } from "./requests";

const ANALYSIS_STATUS: Record<AnalysisRequestStatus, RequestStatus> = {
  ANALYZING: "ANALYZING",
  REVIEWING: "CHECKING",
  DONE: "DONE",
  FAILED: "FAILED",
};

const REPORT_STATUS: Record<ReportStatus, RequestStatus> = {
  RECEIVED: "CHECKING",
  DONE: "DONE",
  REJECTED: "REJECTED",
};

/**
 * 내 기여(`GET /me/contributions`) → 4-3 줄. 응답에 브랜드 · 사진이 없어 비워 두고(「사진 없음」 그림), 바코드로 보낸
 * 요청은 이름 자리에 서버가 14자리로 맞춘 숫자만 오므로 포장에 찍힌 자릿수로 되돌려(`displayGtin`) 「바코드 …」로 보인다. 분석 요청과 정보 수정 요청은 ID가 겹칠 수 있어 앞말을 붙인다
 */
export function toRequestItems(contributions: MyContributions): RequestItem[] {
  return [
    ...contributions.requests.map((r): RequestItem => ({
      id: `request-${r.id}`,
      kind: "analysis",
      status: ANALYSIS_STATUS[r.status],
      brand: null,
      name:
        r.kind === "BARCODE" && r.displayName
          ? `바코드 ${displayGtin(r.displayName)}`
          : (r.displayName ?? ""),
      image: null,
      sentAt: r.requestedAt,
      via: r.kind === "NAME" || r.kind === "KEYWORD" ? "name" : "other",
      productId: r.productId,
    })),
    ...contributions.reports.map((r): RequestItem => ({
      id: `report-${r.id}`,
      kind: "correction",
      status: REPORT_STATUS[r.status],
      brand: null,
      // 제품을 찾지 못하면 이름이 없어 제보 항목 이름(「영양정보가 달라요」)을 둔다
      name: r.productName ?? r.reportTypeLabel,
      image: null,
      sentAt: r.createdAt,
      via: "other",
      productId: r.productId,
    })),
  ];
}
