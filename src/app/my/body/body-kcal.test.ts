import { describe, expect, it } from "vitest";

import type { BodyProfile } from "./body-input";
import {
  ageOf,
  estimateDailyKcal,
  toKcalBand,
  toSavedDailyKcal,
} from "./body-kcal";

const NOW = new Date(2026, 10, 25);
const MAN: BodyProfile = {
  gender: "MALE",
  birthYear: 1998,
  heightCm: 175,
  weightKg: 70,
  activity: "LOW_ACTIVE",
};

describe("estimateDailyKcal", () => {
  it("나이는 한국 시간 올해 − 출생 연도", () => {
    expect(ageOf(MAN, NOW)).toBe(28);
    // UTC 2026-12-31 15:00 = 한국 2027-01-01 00:00
    expect(ageOf(MAN, new Date(Date.UTC(2026, 11, 31, 15)))).toBe(29);
  });

  // 기능명세 CORE_008 「하루 필요 칼로리 식」 19세 이상. 나이 항에는 활동 계수를 곱하지 않는다
  // 남성 28세 175cm 70kg = 395.16 + 계수 × 2058.00, 여성 28세 162cm 55kg = 160.52 + 계수 × 1690.92
  it.each([
    ["MALE", "SEDENTARY", 2450], // 2453.16
    ["MALE", "LOW_ACTIVE", 2680], // 2679.54 — 명세의 확인용 값
    ["MALE", "ACTIVE", 2970], // 2967.66
    ["MALE", "VERY_ACTIVE", 3440], // 3441.00
    ["FEMALE", "SEDENTARY", 1850], // 1851.44
    ["FEMALE", "LOW_ACTIVE", 2050], // 2054.35
    ["FEMALE", "ACTIVE", 2310], // 2307.99
    ["FEMALE", "VERY_ACTIVE", 2610], // 2612.35
  ] as const)("%s %s → %i", (gender, activity, expected) => {
    const body: BodyProfile =
      gender === "MALE"
        ? { ...MAN, activity }
        : {
            gender,
            birthYear: 1998,
            heightCm: 162,
            weightKg: 55,
            activity,
          };
    expect(estimateDailyKcal(body, NOW)).toBe(expected);
  });

  // 14~18세 식. 남성 16세 170cm 60kg = −876.9 + 계수 × 3137.1, 여성 16세 160cm 50kg = −332.5 + 계수 × 1994.4
  it.each([
    ["MALE", "SEDENTARY", 2260], // 2260.20
    ["MALE", "LOW_ACTIVE", 2670], // 2668.02
    ["MALE", "ACTIVE", 3080], // 3075.85
    ["MALE", "VERY_ACTIVE", 3580], // 3577.78
    ["FEMALE", "SEDENTARY", 1660], // 1661.90
    ["FEMALE", "LOW_ACTIVE", 1980], // 1981.00
    ["FEMALE", "ACTIVE", 2280], // 2280.16
    ["FEMALE", "VERY_ACTIVE", 2780], // 2778.76
  ] as const)("청소년 %s %s → %i", (gender, activity, expected) => {
    const [heightCm, weightKg] = gender === "MALE" ? [170, 60] : [160, 50];
    expect(
      estimateDailyKcal(
        { gender, birthYear: 2010, heightCm, weightKg, activity },
        NOW,
      ),
    ).toBe(expected);
  });

  it("올해 − 출생 연도가 18이면 청소년 식, 19면 성인 식", () => {
    // 18세 −1000.7 + 1.13 × 3449.25 = 2896.95, 19세 480.93 + 1.11 × 2058 = 2765.31
    expect(estimateDailyKcal({ ...MAN, birthYear: 2008 }, NOW)).toBe(2900);
    expect(estimateDailyKcal({ ...MAN, birthYear: 2007 }, NOW)).toBe(2770);
  });

  it("정확히 5로 끝나면 올린다(부동소수점 오차로 내려가지 않는다)", () => {
    // 354 − 6.91 × 58 + 9.36 × 65 + 726 × 1.63 = 1745. 내려가면 구간도 2,000에서 1,500으로 바뀐다
    expect(
      estimateDailyKcal(
        {
          gender: "FEMALE",
          birthYear: 1968,
          heightCm: 163,
          weightKg: 65,
          activity: "SEDENTARY",
        },
        NOW,
      ),
    ).toBe(1750);
  });

  it("활동량이 많을수록 높다", () => {
    const kcal = (activity: BodyProfile["activity"]) =>
      estimateDailyKcal({ ...MAN, activity }, NOW);
    expect(kcal("SEDENTARY")).toBeLessThan(kcal("LOW_ACTIVE"));
    expect(kcal("ACTIVE")).toBeLessThan(kcal("VERY_ACTIVE"));
  });
});

describe("toKcalBand", () => {
  it("가장 가까운 기준, 가운데는 위로", () => {
    expect(toKcalBand(1740)).toBe(1500);
    expect(toKcalBand(1750)).toBe(2000);
    expect(toKcalBand(2240)).toBe(2000);
    expect(toKcalBand(2250)).toBe(2500);
    expect(toKcalBand(2650)).toBe(2500);
    expect(toKcalBand(2750)).toBe(3000);
  });

  it("범위 밖은 끝 값", () => {
    expect(toKcalBand(900)).toBe(1500);
    expect(toKcalBand(4200)).toBe(3000);
  });
});

describe("toSavedDailyKcal", () => {
  it("서버 범위(500–6,000) 밖은 끝 값으로 자르고 안은 그대로", () => {
    expect(toSavedDailyKcal(400)).toBe(500);
    expect(toSavedDailyKcal(11930)).toBe(6000);
    expect(toSavedDailyKcal(2570)).toBe(2570);
  });

  it("잘라도 점수 기준 구간은 같다", () => {
    expect(toKcalBand(toSavedDailyKcal(400))).toBe(toKcalBand(400));
    expect(toKcalBand(toSavedDailyKcal(11930))).toBe(toKcalBand(11930));
  });
});
