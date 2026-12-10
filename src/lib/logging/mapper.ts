import type { ScanEventInput, ScanEventLogDto } from "@/lib/logging/types";
import type { BarcodeScan } from "@/lib/product/types";

export function toScanEventBody(input: ScanEventInput): ScanEventLogDto {
  return input.result === "NOT_IN_DATA" || input.result === "CHECKSUM_FAIL"
    ? { result: input.result, barcode: input.barcode, surface: input.surface }
    : { result: input.result, surface: input.surface };
}

/**
 * 스캔 실패 로그의 「데이터에 없음」(`NOT_IN_DATA`)인 조회 결과면 그 바코드, 아니면 null. 미등록 · 이름만 아는 바코드 ·
 * 「이 제품인가요?」 후보는 모두 이 바코드의 제품이 우리 데이터에 없다
 */
export function notInDataBarcode(result: BarcodeScan): string | null {
  return result.outcome === "NOT_FOUND" ||
    result.outcome === "NAME_ONLY" ||
    result.outcome === "CANDIDATE"
    ? result.barcode
    : null;
}
