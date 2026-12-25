import { touchSessionId } from "@/lib/api/identity";
import { notInDataBarcode } from "@/lib/logging/mapper";
import { logEvent, logScanEvent } from "@/lib/logging/track";
import { takeFirstScan } from "@/lib/onboarding/storage";
import type { BarcodeScan } from "@/lib/product/types";
import type { Gtin } from "@/lib/scan/types";

const SEQ_KEY = "nuti_scan_seq";
type Seq = { sessionId: string; count: number };
// 저장이 막힌 브라우저는 이 탭에 있는 동안만 센다
let memory: Seq | null = null;

function readSeq(): Seq | null {
  try {
    const raw = localStorage.getItem(SEQ_KEY);
    return raw ? (JSON.parse(raw) as Seq) : memory;
  } catch {
    return memory;
  }
}

/** 이 방문 세션(30분 무활동이면 끝)에서 몇 번째 스캔인지. 1부터 */
function nextScanSeq(): number {
  const sessionId = touchSessionId();
  const last = readSeq();
  const count = last?.sessionId === sessionId ? last.count + 1 : 1;
  memory = { sessionId, count };
  try {
    localStorage.setItem(SEQ_KEY, JSON.stringify(memory));
  } catch {
    // 위 memory 설명 참고
  }
  return count;
}

/** 바코드 조회 결과 하나(`scan_complete`). 우리 데이터에 없는 바코드면 `scan_not_found`, 그것이 이 기기의 첫
 * 스캔이면 `onboarding_fallback`도 남긴다 */
export function logScanComplete(result: BarcodeScan) {
  const missing = notInDataBarcode(result);
  const first = takeFirstScan();
  logEvent("scan_complete", {
    screen: "3-1",
    props: {
      seq: nextScanSeq(),
      category:
        result.outcome === "RESULT" || result.outcome === "NO_SCORE"
          ? (result.product.category?.code ?? undefined)
          : undefined,
      found: missing === null,
      db_type: result.outcome,
    },
  });
  if (missing === null) return;
  logEvent("scan_not_found", {
    screen: "3-1",
    props: { barcode: missing, db_type: result.outcome },
  });
  if (first)
    logEvent("onboarding_fallback", {
      screen: "3-1",
      props: { type: "not_found" },
    });
}

/** 20초 동안 못 읽어 「바코드를 읽지 못했어요」 시트를 띄웠다. attempt는 3-1을 연 뒤 몇 번째 시트인지 */
export function logRecognizeFail(attempt: number) {
  logScanEvent({ result: "SCAN_FAIL", surface: "3-1" });
  logEvent("scan_recognize_fail", {
    screen: "3-1",
    props: { attempt_n: attempt },
  });
  if (takeFirstScan())
    logEvent("onboarding_fallback", {
      screen: "3-1",
      props: { type: "recognize_fail" },
    });
}

/** 체크 숫자가 틀려 조회하지 않은 바코드. 스캔 실패 로그와 앱 이벤트를 같이 남긴다 */
export function logChecksumFail(barcode: Gtin, screen: string) {
  logScanEvent({ result: "CHECKSUM_FAIL", barcode, surface: screen });
  logEvent("scan_checksum_fail", { screen, props: { input: barcode } });
}
