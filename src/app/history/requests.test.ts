import { describe, expect, it } from "vitest";

import {
  type RequestItem,
  describeRequest,
  groupRequests,
  justSentRowId,
  requestHref,
} from "./requests";

const base: RequestItem = {
  id: "r",
  kind: "analysis",
  status: "ANALYZING",
  brand: null,
  name: "단백질 웨하스 초코",
  image: null,
  sentAt: "2026-10-22T03:00:00Z",
  via: "name",
  productId: null,
};
const now = new Date("2026-11-26T03:00:00Z");

describe("groupRequests", () => {
  it("분석 못 한 요청 → 처리 중 → 완료, 묶음 안은 최신부터, 빈 묶음은 뺀다", () => {
    const groups = groupRequests([
      { ...base, id: "a", status: "ANALYZING", sentAt: "2026-10-22T00:00:00Z" },
      { ...base, id: "b", status: "CHECKING", sentAt: "2026-10-25T00:00:00Z" },
      { ...base, id: "c", status: "FAILED" },
      { ...base, id: "d", kind: "correction", status: "REJECTED" },
    ]);
    expect(
      groups.map((g) => [g.title, g.items.map((i) => i.id).join("")]),
    ).toEqual([
      ["분석 못 한 요청", "c"],
      ["처리 중", "ba"],
      ["완료", "d"],
    ]);
  });
});

describe("describeRequest", () => {
  it("분석 요청은 보낸 방법과 날짜, 이름이 아닌 요청은 날짜만, 확인 중도 같다", () => {
    expect(describeRequest(base, now)).toBe("이름으로 요청, 10월 22일");
    expect(
      describeRequest({ ...base, status: "FAILED", via: "other" }, now),
    ).toBe("10월 22일에 보냈어요");
    expect(describeRequest({ ...base, status: "CHECKING" }, now)).toBe(
      "이름으로 요청, 10월 22일",
    );
  });

  it("정보 수정 요청은 고쳤는지 · 반영하지 않았는지", () => {
    const correction = { ...base, kind: "correction" as const };
    expect(describeRequest({ ...correction, status: "DONE" }, now)).toBe(
      "영양성분 값을 고쳤어요",
    );
    expect(describeRequest({ ...correction, status: "REJECTED" }, now)).toBe(
      "확인해 보니 지금 정보가 맞았어요.",
    );
  });

  it("그림에 없는 상태의 설명(분석 요청 완료 · 정보 수정 요청 확인 중)", () => {
    expect(describeRequest({ ...base, status: "DONE" }, now)).toBe(
      "점수가 나왔어요",
    );
    expect(
      describeRequest({ ...base, kind: "correction", status: "CHECKING" }, now),
    ).toBe("10월 22일에 보냈어요");
  });

  it("한국 날짜로 해를 본다(UTC 12-31 16시 = 한국 1월 1일)", () => {
    expect(
      describeRequest(
        { ...base, sentAt: "2025-12-31T16:00:00Z" },
        new Date("2026-01-01T03:00:00Z"),
      ),
    ).toBe("이름으로 요청, 1월 1일");
  });

  it("지난해 날짜는 연도를 붙인다", () => {
    expect(
      describeRequest({ ...base, sentAt: "2025-12-03T03:00:00Z" }, now),
    ).toBe("이름으로 요청, 2025년 12월 3일");
  });
});

describe("requestHref", () => {
  it("분석 중 · 분석 못 함은 누르는 곳이 아니다", () => {
    expect(requestHref(base)).toBeNull();
    expect(requestHref({ ...base, status: "FAILED" })).toBeNull();
  });

  it("갈 제품이 없거나 아직 점수가 없는 분석 요청(확인 중)은 누르는 곳이 아니다", () => {
    expect(requestHref({ ...base, status: "DONE" })).toBeNull();
    expect(
      requestHref({ ...base, status: "CHECKING", productId: "4" }),
    ).toBeNull();
  });

  it("정보 수정 요청 · 완료한 분석 요청은 3-2", () => {
    expect(
      requestHref({
        ...base,
        kind: "correction",
        status: "CHECKING",
        productId: "4",
      }),
    ).toBe("/product/4");
    expect(requestHref({ ...base, status: "DONE", productId: "4" })).toBe(
      "/product/4",
    );
  });
});

describe("방금 보낸 줄", () => {
  it("날짜 자리에 「방금」을 쓴다", () => {
    expect(describeRequest(base, now, true)).toBe("이름으로 요청, 방금");
    expect(describeRequest({ ...base, via: "other" }, now, true)).toBe(
      "방금 보냈어요",
    );
  });

  it("3-6이 넘긴 요청 번호의 줄만 짚고, 사진 보내기 · 번호 없음은 없다", () => {
    expect(justSentRowId("request", "42")).toBe("request-42");
    expect(justSentRowId("photo", "42")).toBeNull();
    expect(justSentRowId("request", null)).toBeNull();
    expect(justSentRowId(null, "42")).toBeNull();
  });
});
