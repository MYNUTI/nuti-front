import { beforeEach, describe, expect, it, vi } from "vitest";

import type { BarcodeScan } from "@/lib/product/types";
import { stubDocumentCookie, stubLocalStorage } from "@/test/browser";

const logEvent = vi.hoisted(() => vi.fn());
const logScanEvent = vi.hoisted(() => vi.fn());
vi.mock("@/lib/logging/track", () => ({ logEvent, logScanEvent }));

const { logChecksumFail, logRecognizeFail, logScanComplete } =
  await import("./scan-log");
const { forgetVisit } = await import("@/lib/logging/visit");
const { forgetOnboardingCompleted } = await import("@/lib/onboarding/storage");

const missing: BarcodeScan = { outcome: "NOT_FOUND", barcode: "0880" };
const multiple: BarcodeScan = {
  outcome: "MULTIPLE",
  barcode: "0880",
  candidates: [],
};
const seqs = () =>
  logEvent.mock.calls
    .filter(([name]) => name === "scan_complete")
    .map(([, { props }]) => props.seq);

describe("logScanComplete", () => {
  beforeEach(() => {
    logEvent.mockClear();
    logScanEvent.mockClear();
    stubLocalStorage({ nuti_first_scan_done: "1" });
    // 전부터 쓰던 기기(목표 있음)라 첫 방문 이벤트가 섞이지 않는다
    stubDocumentCookie({ nuti_goal: "WEIGHT_LOSS" });
    forgetVisit();
  });

  describe("이 기기의 첫 스캔", () => {
    const fallbacks = () =>
      logEvent.mock.calls
        .filter(([name]) => name === "onboarding_fallback")
        .map(([, { props }]) => props.type);
    beforeEach(() => {
      stubLocalStorage();
      forgetOnboardingCompleted();
    });

    it("데이터에 없으면 not_found를 한 번만 남긴다", () => {
      logScanComplete(missing);
      logScanComplete(missing);
      logRecognizeFail(1);
      expect(fallbacks()).toEqual(["not_found"]);
    });

    it("못 읽으면 recognize_fail을 한 번만 남긴다", () => {
      logRecognizeFail(1);
      logRecognizeFail(2);
      expect(fallbacks()).toEqual(["recognize_fail"]);
    });

    it("첫 스캔이 성공했으면 뒤에 실패해도 남기지 않는다", () => {
      logScanComplete(multiple);
      logScanComplete(missing);
      logRecognizeFail(1);
      expect(fallbacks()).toEqual([]);
    });
  });

  it("데이터에 없는 바코드면 scan_not_found도 남긴다", () => {
    logScanComplete(missing);
    expect(
      logEvent.mock.calls.filter(([name]) => name !== "scan_context"),
    ).toEqual([
      [
        "scan_complete",
        {
          screen: "3-1",
          props: {
            seq: 1,
            category: undefined,
            found: false,
            db_type: "NOT_FOUND",
          },
        },
      ],
      [
        "scan_not_found",
        { screen: "3-1", props: { barcode: "0880", db_type: "NOT_FOUND" } },
      ],
    ]);
  });

  it("제품이 있으면 found이고 중분류 코드를 싣는다", () => {
    logScanComplete({
      outcome: "RESULT",
      barcode: "0880",
      product: { category: { code: "0103" } },
    } as BarcodeScan);
    expect(logEvent.mock.calls.map(([name]) => name)).toEqual([
      "scan_context",
      "scan_complete",
    ]);
    expect(logEvent.mock.calls[1][1].props).toMatchObject({
      category: "0103",
      found: true,
      db_type: "RESULT",
    });
  });

  it("seq는 세션 안에서 늘고 세션이 바뀌면 1부터 다시 센다", () => {
    stubDocumentCookie({
      nuti_goal: "WEIGHT_LOSS",
      nuti_session_id: "seq-a",
    });
    logScanComplete(multiple);
    logScanComplete(multiple);
    stubDocumentCookie({
      nuti_goal: "WEIGHT_LOSS",
      nuti_session_id: "seq-b",
    });
    logScanComplete(multiple);
    expect(seqs()).toEqual([1, 2, 1]);
  });
});

it("logChecksumFail은 스캔 실패 로그와 앱 이벤트를 같이 남긴다", () => {
  logEvent.mockClear();
  logChecksumFail("0880", "3-1");
  expect(logScanEvent).toHaveBeenCalledWith({
    result: "CHECKSUM_FAIL",
    barcode: "0880",
    surface: "3-1",
  });
  expect(logEvent).toHaveBeenCalledWith("scan_checksum_fail", {
    screen: "3-1",
    props: { input: "0880" },
  });
});
