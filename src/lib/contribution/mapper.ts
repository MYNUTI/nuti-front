import { toKstIso } from "@/lib/api/kst";
import type {
  AnalysisRequest,
  AnalysisRequestCreateDto,
  AnalysisRequestDto,
  AnalysisRequestInput,
  MyContributions,
  MyContributionsDto,
  ReportCreateResult,
  ReportCreateResultDto,
} from "@/lib/contribution/types";

export function toAnalysisRequestBody(
  input: AnalysisRequestInput,
): AnalysisRequestCreateDto {
  if (input.type === "NUTRITION_FILL")
    return { type: input.type, productId: Number(input.productId) };
  return input;
}

export function toAnalysisRequest(dto: AnalysisRequestDto): AnalysisRequest {
  return { ...dto, requestId: String(dto.requestId) };
}

export function toReportCreateResult(
  dto: ReportCreateResultDto,
): ReportCreateResult {
  return { ...dto, reportIds: dto.reportIds.map(String) };
}

export function toMyContributions(dto: MyContributionsDto): MyContributions {
  return {
    requests: dto.requests.map((r) => ({
      id: String(r.requestId),
      kind: r.kind,
      displayName: r.displayName ?? null,
      productId: r.productId === undefined ? null : String(r.productId),
      status: r.status,
      requestedAt: toKstIso(r.requestedAt),
    })),
    reports: dto.reports.map((r) => ({
      id: String(r.reportId),
      productId: String(r.productId),
      productName: r.productName ?? null,
      reportTypeLabel: r.reportTypeLabel,
      status: r.status,
      createdAt: toKstIso(r.createdAt),
    })),
  };
}
