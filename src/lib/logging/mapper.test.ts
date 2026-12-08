import { describe, expect, it } from "vitest";
import { notInDataBarcode, toScanEventBody } from "@/lib/logging/mapper";

describe("logging mapper", () => {
  it("스캔 이벤트는 인식된 경우에만 바코드를 보낸다", () => {
    expect(
      toScanEventBody({
        result: "NOT_IN_DATA",
        barcode: "8801062633029",
        surface: "camera",
      }),
    ).toEqual({
      result: "NOT_IN_DATA",
      barcode: "8801062633029",
      surface: "camera",
    });
    expect(toScanEventBody({ result: "PERMISSION_DENIED" })).toEqual({
      result: "PERMISSION_DENIED",
      surface: undefined,
    });
  });
});

describe("notInDataBarcode", () => {
  it("우리 데이터에 제품이 없는 결과(미등록 · 이름만 아는 바코드 · 후보)면 바코드를 준다", () => {
    const barcode = "08801062633029";
    const knownName = { name: "바나나맛우유", company: null };
    expect(notInDataBarcode({ outcome: "NOT_FOUND", barcode })).toBe(barcode);
    expect(notInDataBarcode({ outcome: "NAME_ONLY", barcode, knownName })).toBe(
      barcode,
    );
    expect(
      notInDataBarcode({
        outcome: "CANDIDATE",
        barcode,
        knownName,
        candidate: {
          id: "9",
          name: "바나나맛 우유",
          brandLine: null,
          imageUrl: null,
          state: "ANALYZED",
          stateLabel: "분석 완료",
        },
      }),
    ).toBe(barcode);
  });

  it("제품이 있는 결과(여러 개 포함)는 null", () => {
    expect(
      notInDataBarcode({
        outcome: "MULTIPLE",
        barcode: "08801062633029",
        candidates: [],
      }),
    ).toBeNull();
  });
});
