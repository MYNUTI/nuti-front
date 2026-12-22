import { describe, expect, it } from "vitest";
import {
  toAlternativesPage,
  toBarcodeScan,
  toProductCard,
  toProductResult,
} from "@/lib/product/mapper";
import type { ScanResultDto } from "@/lib/product/types";
import {
  goalResultDto,
  productCardDto,
  productResultDto,
} from "@/test/product";

describe("toProductResult", () => {
  it("상품 ID를 문자열로 바꾸고 두 목표를 목표별로 묶는다", () => {
    const result = toProductResult(productResultDto());
    expect(result.id).toBe("7");
    expect(result.goals?.WEIGHT_LOSS).toMatchObject({ goal: "WEIGHT_LOSS" });
    expect(result.goals?.MUSCLE_GAIN).toMatchObject({ goal: "MUSCLE_GAIN" });
  });

  it("점수가 없으면(goals 빈 배열) goals가 null이다", () => {
    expect(
      toProductResult(productResultDto({ state: "NO_SCORE", goals: [] })).goals,
    ).toBeNull();
  });

  it("한 목표만 오면 다른 목표 점수를 지어내지 않고 null이다", () => {
    expect(
      toProductResult(
        productResultDto({ goals: [goalResultDto("WEIGHT_LOSS")] }),
      ).goals,
    ).toBeNull();
  });

  it("구매 링크에서 빠진 키는 null로, 가격 지남 여부는 false로 채운다", () => {
    expect(toProductResult(productResultDto()).purchase).toEqual({
      matchType: "NONE",
      url: null,
      saleStatus: null,
      price: null,
      per100Price: null,
      per100Unit: null,
      bundleCount: null,
      unitPrice: null,
      priceCheckedAt: null,
      priceStale: false,
      isAd: false,
      adNotice: null,
    });
  });

  it("구매 링크가 있으면 그대로 담는다", () => {
    const purchase = {
      vendor: "COUPANG",
      url: "https://link.coupang.com/a/1",
      matchType: "EXACT" as const,
      saleStatus: "ON_SALE" as const,
      price: 1500,
      per100Price: 3750,
      per100Unit: "g",
      unitPrice: 1500,
      priceCheckedAt: "2026-11-20T10:00:00",
      priceStale: true,
      isAd: true,
      adNotice: "쿠팡 파트너스 활동으로 수수료를 받을 수 있어요",
    };
    expect(toProductResult(productResultDto({ purchase })).purchase).toEqual({
      matchType: "EXACT",
      url: purchase.url,
      saleStatus: "ON_SALE",
      price: 1500,
      per100Price: 3750,
      per100Unit: "g",
      bundleCount: null,
      unitPrice: 1500,
      priceCheckedAt: purchase.priceCheckedAt,
      priceStale: true,
      isAd: true,
      adNotice: purchase.adNotice,
    });
  });
});

describe("toBarcodeScan", () => {
  it.each(["RESULT", "NO_SCORE"] as const)(
    "%s는 결과 화면 모델을 담는다",
    (outcome) => {
      expect(
        toBarcodeScan({
          outcome,
          barcode: "8801062633029",
          result: productResultDto(),
          candidates: null,
          knownName: null,
        }),
      ).toMatchObject({ outcome, product: { id: "7" } });
    },
  );

  it("MULTIPLE은 후보 ID를 문자열로 바꾼다", () => {
    expect(
      toBarcodeScan({
        outcome: "MULTIPLE",
        barcode: "8801062633029",
        result: null,
        candidates: [
          {
            productId: 8,
            name: "두유 190ml",
            brandLine: null,
            imageUrl: null,
            state: "ANALYZED",
            stateLabel: "분석 완료",
          },
        ],
        knownName: null,
      }),
    ).toEqual({
      outcome: "MULTIPLE",
      barcode: "8801062633029",
      candidates: [
        {
          id: "8",
          name: "두유 190ml",
          brandLine: null,
          imageUrl: null,
          state: "ANALYZED",
          stateLabel: "분석 완료",
        },
      ],
    });
  });

  it("NOT_FOUND는 서버가 정규화한 바코드만 담는다", () => {
    expect(
      toBarcodeScan({
        outcome: "NOT_FOUND",
        barcode: "8801062633029",
        result: null,
        candidates: null,
        knownName: null,
      }),
    ).toEqual({ outcome: "NOT_FOUND", barcode: "8801062633029" });
  });

  it("CANDIDATE는 후보 하나와 바코드 이름을 담는다", () => {
    expect(
      toBarcodeScan({
        outcome: "CANDIDATE",
        barcode: "8801062633029",
        result: null,
        candidates: [
          {
            productId: 9,
            name: "바나나맛 우유 240ml",
            brandLine: "빙그레",
            imageUrl: null,
            state: "ANALYZED",
            stateLabel: "분석 완료",
          },
        ],
        knownName: { name: "바나나맛우유", company: "빙그레" },
      }),
    ).toEqual({
      outcome: "CANDIDATE",
      barcode: "8801062633029",
      candidate: {
        id: "9",
        name: "바나나맛 우유 240ml",
        brandLine: "빙그레",
        imageUrl: null,
        state: "ANALYZED",
        stateLabel: "분석 완료",
      },
      knownName: { name: "바나나맛우유", company: "빙그레" },
    });
  });

  it("모르는 결과 종류는 미등록으로 본다", () => {
    expect(
      toBarcodeScan({
        outcome: "SOMETHING_NEW",
        barcode: "8801062633029",
        result: null,
        candidates: null,
        knownName: null,
      } as unknown as ScanResultDto),
    ).toEqual({ outcome: "NOT_FOUND", barcode: "8801062633029" });
  });

  it("CANDIDATE에 후보가 없으면 NAME_ONLY로 본다", () => {
    expect(
      toBarcodeScan({
        outcome: "CANDIDATE",
        barcode: "8801062633029",
        result: null,
        candidates: [],
        knownName: { name: "바나나맛우유", company: "빙그레" },
      }),
    ).toEqual({
      outcome: "NAME_ONLY",
      barcode: "8801062633029",
      knownName: { name: "바나나맛우유", company: "빙그레" },
    });
  });

  it("NAME_ONLY는 바코드 이름만 담는다", () => {
    expect(
      toBarcodeScan({
        outcome: "NAME_ONLY",
        barcode: "8801062633029",
        result: null,
        candidates: null,
        knownName: { name: "바나나맛우유", company: null },
      }),
    ).toEqual({
      outcome: "NAME_ONLY",
      barcode: "8801062633029",
      knownName: { name: "바나나맛우유", company: null },
    });
  });
});

describe("toProductCard", () => {
  it("ID를 문자열로 바꾸고 두 목표를 목표별로 묶는다. 태그는 좋고 나쁨과 함께 옮기고 빠진 sortValue·better는 null이다", () => {
    expect(toProductCard(productCardDto())).toEqual({
      id: "7",
      name: "두유",
      brandLine: "정식품",
      imageUrl: null,
      state: "ANALYZED",
      stateLabel: "분석 완료",
      goals: {
        WEIGHT_LOSS: {
          goal: "WEIGHT_LOSS",
          score: 88,
          grade: "B",
          label: "맞는 편",
        },
        MUSCLE_GAIN: {
          goal: "MUSCLE_GAIN",
          score: 40,
          grade: "D",
          label: "안 맞는 편",
        },
      },
      tags: [
        { text: "고단백", type: "GOOD" },
        { text: "고당", type: "BAD" },
      ],
      sortValue: null,
      better: null,
      saved: false,
    });
  });

  it("점수가 없는 카드는 goals가 null이다", () => {
    expect(
      toProductCard(productCardDto({ state: "NO_SCORE", goals: [] })).goals,
    ).toBeNull();
  });

  it("더 맞는 제품 표시가 오면 담는다", () => {
    expect(
      toProductCard(
        productCardDto({ better: { status: "AVAILABLE", count: 3 } }),
      ).better,
    ).toEqual({ status: "AVAILABLE", count: 3 });
  });
});

describe("toProductResult · 성분 % 기준", () => {
  it("서버 기준(dailyBasis)을 그대로 담고, 없으면(배포 전 서버) 1일 기준치로 채운다", () => {
    const mine = {
      type: "MY_DAILY" as const,
      kcal: 2500,
      percentLabel: "내 하루 기준",
      compareNote: "내 하루 기준(2,500kcal)과 비교했어요",
    };
    expect(
      toProductResult(productResultDto({ dailyBasis: mine })).dailyBasis,
    ).toEqual(mine);
    expect(toProductResult(productResultDto()).dailyBasis).toEqual({
      type: "DAILY_VALUE",
      kcal: 2000,
      percentLabel: "1일 기준치",
      compareNote: "1일 영양성분 기준치와 비교했어요",
    });
  });
});

describe("toAlternativesPage", () => {
  it("단종 1위면 nextRank를 옮긴다", () => {
    expect(
      toAlternativesPage({
        current: productCardDto(),
        goal: "WEIGHT_LOSS",
        kcalBand: 2000,
        total: 0,
        page: 0,
        size: 20,
        hasNext: false,
        nextRank: true,
        items: [],
      }).nextRank,
    ).toBe(true);
  });

  it("지금 제품과 후보 카드를 바꾸고 성분 차이는 그대로 둔다", () => {
    const diff = {
      nutrient: "CALORIES",
      label: "칼로리",
      unit: "kcal",
      diff: -29,
      text: "칼로리 −29kcal",
    };
    expect(
      toAlternativesPage({
        current: productCardDto(),
        goal: "WEIGHT_LOSS",
        kcalBand: 2000,
        total: 1,
        page: 0,
        size: 20,
        hasNext: false,
        items: [{ product: productCardDto({ productId: 8 }), diffs: [diff] }],
      }),
    ).toMatchObject({
      current: { id: "7" },
      goal: "WEIGHT_LOSS",
      total: 1,
      hasNext: false,
      // 배포 전 서버는 필드가 없다
      nextRank: false,
      items: [{ product: { id: "8" }, diffs: [diff] }],
    });
  });
});
