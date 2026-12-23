import { describe, expect, it } from "vitest";
import { toProductCard, toProductResult } from "@/lib/product/mapper";
import type { NutrientRowDto } from "@/lib/product/types";
import {
  goalResultDto,
  productCardDto,
  productResultDto,
} from "@/test/product";

import {
  joinAlternativePages,
  toBetterItems,
  toExcludedProduct,
  toPurchaseTap,
  toScore,
  toScreenProduct,
  toServing,
} from "./to-screen";

const amount = (value: number | null, dvPercent: number | null = null) => ({
  value,
  dvPercent,
  level: null,
  levelLabel: dvPercent === null ? null : "보통",
});

const row = (
  nutrient: NutrientRowDto["nutrient"],
  overrides: Partial<NutrientRowDto> = {},
): NutrientRowDto => ({
  nutrient,
  label: nutrient,
  unit: "g",
  per100g: amount(1, 2),
  perServing: null,
  missing: false,
  tones: null,
  ...overrides,
});

describe("toScreenProduct", () => {
  it("내 목표 결과를 점수 · 등급 구간 · 이유로, 다른 목표를 미리 보기로 둔다", () => {
    const product = toProductResult(
      productResultDto({
        goals: [
          goalResultDto("WEIGHT_LOSS", {
            score: 62,
            grade: "C",
            goods: [
              {
                nutrient: "PROTEIN",
                text: "단백질이 많아요",
                missing: false,
                note: null,
              },
            ],
            bads: [
              {
                nutrient: "CALORIES",
                text: "칼로리가 높은 편이에요",
                missing: false,
                note: null,
              },
            ],
          }),
          goalResultDto("MUSCLE_GAIN", { score: 91, grade: "A" }),
        ],
      }),
    );
    expect(toScreenProduct(product, "diet", [])).toMatchObject({
      goal: "diet",
      score: 62,
      band: 3,
      rank: null,
      reasons: { good: ["단백질이 많아요"], bad: ["칼로리가 높은 편이에요"] },
      preview: { muscle: { score: 91, band: 1 } },
    });
    expect(toScreenProduct(product, "muscle", [])).toMatchObject({
      score: 91,
      band: 1,
      preview: { diet: { score: 62, band: 3 } },
    });
  });

  it("순위는 분류 이름 · 전체 수와 함께 목표마다 옮긴다", () => {
    const product = toProductResult(
      productResultDto({
        goals: [
          goalResultDto("WEIGHT_LOSS", {
            rank: {
              categoryName: "프로틴바·간식",
              total: 48,
              rank: 12,
              text: "프로틴바·간식 48개 중 12위",
            },
          }),
          goalResultDto("MUSCLE_GAIN"),
        ],
      }),
    );
    expect(toScreenProduct(product, "diet", [])).toMatchObject({
      rank: { categoryName: "프로틴바·간식", position: 12, total: 48 },
      preview: { muscle: { rank: null } },
    });
  });

  it("서버가 TOP이고 더 높은 제품이 0개일 때만 같은 종류에서 가장 높다고 본다", () => {
    const top = (better: {
      status: "TOP" | "AVAILABLE" | "NONE";
      count: number;
    }) =>
      toScreenProduct(
        toProductResult(
          productResultDto({
            goals: [
              goalResultDto("WEIGHT_LOSS", { better }),
              goalResultDto("MUSCLE_GAIN"),
            ],
          }),
        ),
        "diet",
        [],
      )!.topOfCategory;
    expect(top({ status: "TOP", count: 0 })).toBe(true);
    // A · B인데 더 높은 제품이 있으면 「가장 높아요」를 빼야 한다
    expect(top({ status: "TOP", count: 3 })).toBe(false);
    expect(top({ status: "NONE", count: 0 })).toBe(false);
  });

  it("점수가 없는 제품은 null", () => {
    const product = toProductResult(
      productResultDto({ state: "NO_SCORE", goals: [] }),
    );
    expect(toScreenProduct(product, "diet", [])).toBeNull();
  });

  it("칼로리 · 단백질 · 당류를 처음 보이는 줄로, 포화지방 · 트랜스지방 · 콜레스테롤 · 나트륨 · 식이섬유를 이 순서로 펼치는 줄로 둔다", () => {
    const product = toProductResult(
      productResultDto({
        basis: "100g",
        nutrients: [
          row("SODIUM"),
          row("SUGAR"),
          row("FAT"),
          row("DIETARY_FIBER"),
          row("SATURATED_FAT"),
          row("CALORIES", { unit: "kcal", perServing: amount(165, 8) }),
          row("PROTEIN"),
        ],
      }),
    );
    const { nutrition } = toScreenProduct(product, "diet", [])!;
    expect(nutrition.unit).toBe("g");
    expect(nutrition.main.map((n) => n.key)).toEqual([
      "CALORIES",
      "PROTEIN",
      "SUGAR",
    ]);
    // 탄수화물 · 지방은 보이지 않는다
    expect(nutrition.more.map((n) => n.key)).toEqual([
      "SATURATED_FAT",
      "SODIUM",
      "DIETARY_FIBER",
    ]);
    expect(nutrition.main[0]).toEqual({
      key: "CALORIES",
      label: "CALORIES",
      unit: "kcal",
      per100: { value: 1, dvPercent: 2, levelLabel: "보통" },
      perServing: { value: 165, dvPercent: 8, levelLabel: "보통" },
    });
  });

  it("판매 중이 아니면 받은 상태 글자를 생산 상태로 둔다", () => {
    const of = (state: "ANALYZED" | "STOCK_REMAINING") =>
      toScreenProduct(
        toProductResult(
          productResultDto({ state, stateLabel: "생산 중단 · 재고 판매 중" }),
        ),
        "diet",
        [],
      )!.production;
    expect(of("ANALYZED")).toBeNull();
    expect(of("STOCK_REMAINING")).toEqual({
      label: "생산 중단 · 재고 판매 중",
    });
  });

  it("구매 링크: 정확히 찾은 상품은 가격 줄, 이름 검색뿐이면 품절 모양, 없으면 쿠팡을 뺀다", () => {
    const of = (purchase: Parameters<typeof productResultDto>[0]) =>
      toScreenProduct(toProductResult(productResultDto(purchase)), "diet", [])!;
    expect(
      of({
        purchase: {
          matchType: "EXACT",
          url: "https://link.coupang.com/a",
          price: 12900,
          priceCheckedAt: "2026-11-16T09:00:00",
          isAd: true,
        },
      }),
    ).toMatchObject({
      coupangUrl: "https://link.coupang.com/a",
      coupangSoldOut: false,
      coupangPrice: { kind: "single", amount: 12900, date: "2026-11-16" },
    });
    expect(
      of({
        purchase: {
          matchType: "NAME_SEARCH",
          url: "https://link.coupang.com/s",
          isAd: true,
        },
      }),
    ).toMatchObject({
      coupangUrl: "https://link.coupang.com/s",
      coupangSoldOut: true,
      coupangPrice: null,
    });
    expect(of({ purchase: { matchType: "NONE", isAd: false } })).toMatchObject({
      coupangUrl: null,
      coupangPrice: null,
    });
  });

  it("다른 용량: 묶음 수 · 1개당 값을 읽었으면 묶음 가격 줄, 못 읽었으면 「다른 용량」", () => {
    const of = (purchase: Parameters<typeof productResultDto>[0]) =>
      toScreenProduct(toProductResult(productResultDto(purchase)), "diet", [])!
        .coupangPrice;
    expect(
      of({
        purchase: {
          matchType: "OTHER_SIZE",
          url: "https://link.coupang.com/b",
          saleStatus: "ON_SALE",
          bundleCount: 6,
          unitPrice: 2150,
          priceCheckedAt: "2026-11-16T09:00:00",
          isAd: true,
        },
      }),
    ).toEqual({
      kind: "bundle",
      count: 6,
      unitAmount: 2150,
      date: "2026-11-16",
    });
    expect(
      of({
        purchase: {
          matchType: "OTHER_SIZE",
          url: "https://link.coupang.com/b",
          saleStatus: "ON_SALE",
          isAd: true,
        },
      }),
    ).toEqual({ kind: "otherSize" });
  });

  it("판매 상태를 확인하지 못했으면 정확히 찾은 상품이어도 가격 없이 「쿠팡에서 찾아보기」", () => {
    expect(
      toScreenProduct(
        toProductResult(
          productResultDto({
            purchase: {
              matchType: "EXACT",
              url: "https://link.coupang.com/s",
              saleStatus: "UNKNOWN",
              isAd: true,
            },
          }),
        ),
        "diet",
        [],
      ),
    ).toMatchObject({ coupangSoldOut: true, coupangPrice: null });
  });

  it("쿠팡 버튼 이벤트: 같은 용량인지 · 가격이 보였는지 · 「쿠팡에서 찾아보기」였는지", () => {
    const of = (purchase: Parameters<typeof productResultDto>[0]) =>
      toPurchaseTap(toProductResult(productResultDto(purchase)).purchase);
    const url = "https://link.coupang.com/a";
    const priceCheckedAt = "2026-11-16T09:00:00";
    expect(
      of({
        purchase: {
          matchType: "EXACT",
          url,
          price: 12900,
          priceCheckedAt,
          isAd: true,
        },
      }),
    ).toEqual({ same_size: true, price_shown: true, sold_out: false });
    expect(
      of({
        purchase: {
          matchType: "OTHER_SIZE",
          url,
          bundleCount: 6,
          unitPrice: 2150,
          priceCheckedAt,
          isAd: true,
        },
      }),
    ).toEqual({ same_size: false, price_shown: true, sold_out: false });
    expect(
      of({ purchase: { matchType: "OTHER_SIZE", url, isAd: true } }),
    ).toEqual({ same_size: false, price_shown: false, sold_out: false });
    expect(
      of({
        purchase: {
          matchType: "EXACT",
          url,
          saleStatus: "UNKNOWN",
          isAd: true,
        },
      }),
    ).toEqual({ same_size: true, price_shown: false, sold_out: true });
  });

  it("서버가 몸 정보로 구간을 정했다고 할 때만 내 몸에 맞춘 것으로 본다(2,000이어도)", () => {
    const of = (kcalBand: number, bodyApplied: boolean) =>
      toScreenProduct(
        toProductResult(productResultDto({ kcalBand, bodyApplied })),
        "diet",
        [],
      )!.bodyFitKcal;
    expect(of(2000, false)).toBeNull();
    expect(of(2000, true)).toBe(2000);
    expect(of(1600, true)).toBe(1600);
  });

  it("성분 % 기준 · 아쉬운 점 아래 글을 옮긴다. 내 하루 기준이면 mine", () => {
    const product = toScreenProduct(
      toProductResult(
        productResultDto({
          dailyBasis: {
            type: "MY_DAILY",
            kcal: 2500,
            percentLabel: "내 하루 기준",
            compareNote: "내 하루 기준(2,500kcal)과 비교했어요",
          },
          goals: [
            goalResultDto("WEIGHT_LOSS", {
              badsNote: "1일 영양성분 기준치로 본 아쉬운 점이에요",
            }),
            goalResultDto("MUSCLE_GAIN"),
          ],
        }),
      ),
      "diet",
      [],
    )!;
    expect(product.daily).toEqual({
      percentLabel: "내 하루 기준",
      compareNote: "내 하루 기준(2,500kcal)과 비교했어요",
      mine: true,
    });
    expect(product.badsNote).toBe("1일 영양성분 기준치로 본 아쉬운 점이에요");
    expect(product.preview.muscle?.badsNote).toBeNull();
    // 내 몸에 맞추지 않은 사람은 1일 기준치
    expect(
      toScreenProduct(toProductResult(productResultDto()), "diet", [])!.daily
        .mine,
    ).toBe(false);
  });

  it("분류 · 사진 · 환자용 · 저장 여부를 옮긴다", () => {
    const product = toScreenProduct(
      toProductResult(
        productResultDto({
          category: { code: "01S4", name: "프로틴바·간식" },
          imageUrl: "https://img.example/7.jpg",
          patientFoodNote: "환자용 식품이에요",
          saved: true,
        }),
      ),
      "diet",
      [],
    )!;
    expect(product).toMatchObject({
      category: "프로틴바·간식",
      categoryCode: "01S4",
      image: { src: "https://img.example/7.jpg" },
      patientFood: true,
      saved: true,
    });
  });

  it("코드가 없는 분류는 이름만 옮긴다", () => {
    expect(
      toScreenProduct(
        toProductResult(
          productResultDto({ category: { code: null, name: "간식" } }),
        ),
        "diet",
        [],
      ),
    ).toMatchObject({ category: "간식", categoryCode: null });
  });
});

describe("toServing", () => {
  it("성분표 글자에서 양을 떼어 이름만 남긴다", () => {
    expect(toServing({ text: "1개(40g)", amount: 40, unit: "g" })).toEqual({
      label: "1개",
      amount: 40,
    });
  });

  it("양만 적혀 있으면 「1회 제공량」", () => {
    expect(toServing({ text: "190 mL", amount: 190, unit: "mL" })).toEqual({
      label: "1회 제공량",
      amount: 190,
    });
  });

  it("양을 못 읽었거나 1회 제공량이 없으면 null", () => {
    expect(toServing({ text: "1봉지", amount: null, unit: null })).toBeNull();
    expect(toServing(null)).toBeNull();
  });
});

describe("toBetterItems", () => {
  it("내 목표 점수 · 등급 구간과 나아진 두 성분으로 카드를 만든다", () => {
    const card = toProductCard(
      productCardDto({ productId: 11, imageUrl: "https://img.example/11.jpg" }),
    );
    const diff = (text: string) => ({
      nutrient: "SUGAR" as const,
      label: "X",
      unit: "g" as const,
      diff: -1,
      text,
    });
    expect(
      toBetterItems(
        [
          {
            product: card,
            diffs: [
              diff("칼로리 −90kcal"),
              diff("당류 −8.3g"),
              diff("나트륨 −1mg"),
            ],
          },
        ],
        "muscle",
      ),
    ).toEqual([
      {
        id: "11",
        brand: "정식품",
        name: "두유",
        image: "https://img.example/11.jpg",
        imageSize: 400,
        excluded: false,
        ended: false,
        sortText: null,
        score: 40,
        band: 4,
        tags: [
          { label: "고단백", warn: false },
          { label: "고당", warn: true },
        ],
        diff: "칼로리 −90kcal, 당류 −8.3g",
      },
    ]);
  });

  it("점수가 없는 카드는 뺀다", () => {
    const card = toProductCard(productCardDto({ goals: [] }));
    expect(toBetterItems([{ product: card, diffs: [] }], "diet")).toEqual([]);
  });
});

describe("toScore", () => {
  it("소수 한 자리 점수를 점수 링과 같은 정수로 맞춘다", () => {
    expect(toScore(72.4)).toBe(72);
    expect(toScore(72.5)).toBe(73);
  });

  it("내 목표 · 미리 보기 · 더 맞는 제품 점수가 모두 정수다", () => {
    const product = toScreenProduct(
      toProductResult(
        productResultDto({
          goals: [
            goalResultDto("WEIGHT_LOSS", { score: 61.6 }),
            goalResultDto("MUSCLE_GAIN", { score: 90.2 }),
          ],
        }),
      ),
      "diet",
      [
        {
          product: toProductCard(
            productCardDto({
              goals: [
                {
                  goal: "WEIGHT_LOSS",
                  score: 88.5,
                  grade: "B",
                  label: "맞는 편",
                },
                {
                  goal: "MUSCLE_GAIN",
                  score: 40,
                  grade: "D",
                  label: "안 맞는 편",
                },
              ],
            }),
          ),
          diffs: [],
        },
      ],
    )!;
    expect(product.score).toBe(62);
    expect(product.preview.muscle?.score).toBe(90);
    expect(product.better[0].score).toBe(89);
  });
});

describe("toExcludedProduct", () => {
  it("점수를 매기지 않는 종류는 8줄을 정해진 순서로 100g당 값만, 없는 줄은 표시 없음으로 둔다", () => {
    const product = toProductResult(
      productResultDto({
        state: "SCORE_EXCLUDED",
        goals: [],
        basis: "100g",
        nutrients: [
          row("SODIUM", {
            label: "나트륨",
            unit: "mg",
            per100g: amount(15, 1),
          }),
          row("CARBOHYDRATE", { label: "탄수화물" }),
          row("CALORIES", {
            label: "칼로리",
            unit: "kcal",
            per100g: amount(45, 2),
          }),
          row("SUGAR", { label: "당류", per100g: amount(null) }),
        ],
      }),
    );
    const screen = toExcludedProduct(product);
    expect(screen.unit).toBe("g");
    expect(screen.nutrients).toEqual([
      { key: "CALORIES", label: "칼로리", value: 45, unit: "kcal" },
      { key: "PROTEIN", label: "단백질", value: null, unit: "g" },
      { key: "SUGAR", label: "당류", value: null, unit: "g" },
      { key: "SATURATED_FAT", label: "포화지방", value: null, unit: "g" },
      { key: "TRANS_FAT", label: "트랜스지방", value: null, unit: "g" },
      { key: "CHOLESTEROL", label: "콜레스테롤", value: null, unit: "mg" },
      { key: "SODIUM", label: "나트륨", value: 15, unit: "mg" },
      { key: "DIETARY_FIBER", label: "식이섬유", value: null, unit: "g" },
    ]);
  });

  it("100mL 기준이면 단위가 mL이다", () => {
    const screen = toExcludedProduct(
      toProductResult(
        productResultDto({
          state: "SCORE_EXCLUDED",
          goals: [],
          basis: "100mL",
        }),
      ),
    );
    expect(screen.unit).toBe("mL");
  });
});

describe("joinAlternativePages", () => {
  it("페이지를 잇고, 밀려 다시 온 제품은 처음 받은 것만 둔다", () => {
    const alt = (productId: number) => ({
      product: toProductCard(productCardDto({ productId })),
      diffs: [],
    });
    const joined = joinAlternativePages([
      { items: [alt(1), alt(2)] },
      { items: [alt(2), alt(3)] },
    ]);
    expect(joined.map((a) => a.product.id)).toEqual(["1", "2", "3"]);
    expect(joinAlternativePages([])).toEqual([]);
  });
});
