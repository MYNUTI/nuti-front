import { describe, expect, it } from "vitest";
import type { MyRequest, MyReport } from "@/lib/contribution/types";

import { toRequestItems } from "./to-requests";

const request: MyRequest = {
  id: "3",
  kind: "NAME",
  displayName: "고소한 두유",
  productId: null,
  status: "ANALYZING",
  requestedAt: "2026-12-03T09:00:00+09:00",
};

const report: MyReport = {
  id: "3",
  productId: "7",
  productName: "두유",
  reportTypeLabel: "영양정보가 달라요",
  status: "RECEIVED",
  createdAt: "2026-12-01T09:00:00+09:00",
};

describe("toRequestItems", () => {
  it("분석 요청은 상태를 화면 상태로, 이름 · 검색어 요청은 「이름으로 요청」으로", () => {
    expect(
      toRequestItems({
        requests: [
          request,
          { ...request, id: "4", kind: "KEYWORD", status: "REVIEWING" },
        ],
        reports: [],
      }),
    ).toEqual([
      {
        id: "request-3",
        kind: "analysis",
        status: "ANALYZING",
        brand: null,
        name: "고소한 두유",
        image: null,
        sentAt: "2026-12-03T09:00:00+09:00",
        via: "name",
        productId: null,
      },
      expect.objectContaining({ status: "CHECKING", via: "name" }),
    ]);
  });

  it("바코드 요청은 서버의 14자리를 포장 자릿수로 되돌려 「바코드」를 붙이고 날짜만 보인다", () => {
    const [item] = toRequestItems({
      requests: [
        { ...request, kind: "BARCODE", displayName: "08801062633029" },
      ],
      reports: [],
    });
    expect(item).toMatchObject({
      name: "바코드 8801062633029",
      via: "other",
    });
  });

  it("성분 보강 요청은 제품으로 갈 수 있다", () => {
    const [item] = toRequestItems({
      requests: [
        {
          ...request,
          kind: "PRODUCT",
          displayName: "두유",
          productId: "7",
          status: "DONE",
        },
      ],
      reports: [],
    });
    expect(item).toMatchObject({ productId: "7", via: "other" });
  });

  it("제보는 정보 수정 요청이고 접수는 확인 중, 같은 ID의 분석 요청과 키가 겹치지 않는다", () => {
    const items = toRequestItems({
      requests: [request],
      reports: [
        report,
        { ...report, id: "4", status: "REJECTED", productName: null },
      ],
    });
    expect(items.map((i) => i.id)).toEqual([
      "request-3",
      "report-3",
      "report-4",
    ]);
    expect(items[1]).toMatchObject({
      kind: "correction",
      status: "CHECKING",
      name: "두유",
      productId: "7",
    });
    expect(items[2]).toMatchObject({
      status: "REJECTED",
      name: "영양정보가 달라요",
    });
  });
});
