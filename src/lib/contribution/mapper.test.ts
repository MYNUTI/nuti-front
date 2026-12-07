import { describe, expect, it } from "vitest";
import {
  toAnalysisRequest,
  toAnalysisRequestBody,
  toMyContributions,
  toReportCreateResult,
} from "@/lib/contribution/mapper";

describe("toAnalysisRequestBody", () => {
  it("유형에 맞는 식별값 하나만 보낸다", () => {
    expect(
      toAnalysisRequestBody({ type: "NEW_PRODUCT", barcode: "8801062633029" }),
    ).toEqual({ type: "NEW_PRODUCT", barcode: "8801062633029" });
    expect(
      toAnalysisRequestBody({ type: "NEW_PRODUCT", keyword: "두유" }),
    ).toEqual({ type: "NEW_PRODUCT", keyword: "두유" });
    expect(
      toAnalysisRequestBody({ type: "NUTRITION_FILL", productId: "7" }),
    ).toEqual({ type: "NUTRITION_FILL", productId: 7 });
    expect(
      toAnalysisRequestBody({
        type: "NEW_PRODUCT",
        productName: "고소한 두유",
        originKeyword: "두유",
      }),
    ).toEqual({
      type: "NEW_PRODUCT",
      productName: "고소한 두유",
      originKeyword: "두유",
    });
  });
});

describe("toAnalysisRequest", () => {
  it("요청 ID를 문자열로 바꾼다", () => {
    expect(
      toAnalysisRequest({
        requestId: 3,
        type: "NEW_PRODUCT",
        requestCount: 2,
        status: "ANALYZING",
        statusLabel: "분석 중",
        alreadyRequested: true,
        message: "이미 요청된 제품이에요",
      }),
    ).toEqual({
      requestId: "3",
      type: "NEW_PRODUCT",
      requestCount: 2,
      status: "ANALYZING",
      statusLabel: "분석 중",
      alreadyRequested: true,
      message: "이미 요청된 제품이에요",
    });
  });
});

describe("toReportCreateResult", () => {
  it("새로 만든 제보 ID를 문자열로 바꾸고 겹친 항목은 그대로 둔다", () => {
    expect(
      toReportCreateResult({
        reportIds: [11],
        duplicateTypes: ["NUTRITION"],
        duplicate: false,
        status: "RECEIVED",
        statusLabel: "확인 중",
        message: "보내 주셔서 고마워요",
      }),
    ).toMatchObject({ reportIds: ["11"], duplicateTypes: ["NUTRITION"] });
  });
});

describe("toMyContributions", () => {
  it("ID를 문자열로, 빠진 값을 null로, 서버 시각을 한국 시각으로 바꾼다", () => {
    expect(
      toMyContributions({
        summary: {
          requestCount: 2,
          requestInProgress: 1,
          requestDone: 1,
          requestFailed: 0,
          reportCount: 1,
          reportReviewing: 1,
          reportDone: 0,
          reportRejected: 0,
        },
        requests: [
          {
            requestId: 3,
            kind: "BARCODE",
            displayName: "08801062633029",
            status: "ANALYZING",
            statusLabel: "분석 중",
            requestedAt: "2026-12-03T09:00:00",
          },
          {
            requestId: 4,
            kind: "PRODUCT",
            displayName: "두유",
            productId: 7,
            status: "DONE",
            statusLabel: "완료",
            requestedAt: "2026-12-02T09:00:00",
          },
        ],
        reports: [
          {
            reportId: 5,
            productId: 7,
            reportType: "NUTRITION",
            reportTypeLabel: "영양정보가 달라요",
            status: "RECEIVED",
            statusLabel: "확인 중",
            createdAt: "2026-12-01T09:00:00",
          },
        ],
      }),
    ).toEqual({
      requests: [
        {
          id: "3",
          kind: "BARCODE",
          displayName: "08801062633029",
          productId: null,
          status: "ANALYZING",
          requestedAt: "2026-12-03T09:00:00+09:00",
        },
        {
          id: "4",
          kind: "PRODUCT",
          displayName: "두유",
          productId: "7",
          status: "DONE",
          requestedAt: "2026-12-02T09:00:00+09:00",
        },
      ],
      reports: [
        {
          id: "5",
          productId: "7",
          productName: null,
          reportTypeLabel: "영양정보가 달라요",
          status: "RECEIVED",
          createdAt: "2026-12-01T09:00:00+09:00",
        },
      ],
    });
  });
});
