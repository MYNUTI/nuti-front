import { describe, expect, it } from "vitest";

import { dailyReference } from "./daily-reference";

describe("dailyReference", () => {
  it("【최종】 5-7b 그림 값(남성 28세 · 2,500kcal)", () => {
    expect(dailyReference("MALE", 28, 2500)).toEqual({
      proteinG: 65,
      fiberG: 30,
      sugarG: 125,
      saturatedFatG: 19.4,
      transFatG: 2.7,
      sodiumMg: 2300,
    });
  });

  // 기능명세 CORE_008 표의 나이 경계
  it.each([
    ["MALE", 14, 60, 25, 2300],
    ["MALE", 15, 65, 25, 2300],
    ["MALE", 18, 65, 25, 2300],
    ["MALE", 19, 65, 30, 2300],
    ["MALE", 49, 65, 30, 2300],
    ["MALE", 50, 60, 30, 2300],
    ["MALE", 64, 60, 30, 2300],
    ["MALE", 65, 60, 30, 1900],
    ["MALE", 74, 60, 30, 1900],
    ["MALE", 75, 60, 30, 1800],
    ["FEMALE", 14, 55, 20, 2300],
    ["FEMALE", 29, 55, 20, 2300],
    ["FEMALE", 30, 50, 20, 2300],
    ["FEMALE", 49, 50, 20, 2300],
    ["FEMALE", 50, 50, 25, 2300],
    ["FEMALE", 65, 50, 25, 1900],
    ["FEMALE", 75, 50, 25, 1800],
  ] as const)(
    "%s %i세 → 단백질 %i · 식이섬유 %i · 나트륨 %i",
    (gender, age, proteinG, fiberG, sodiumMg) => {
      expect(dailyReference(gender, age, 2000)).toMatchObject({
        proteinG,
        fiberG,
        sodiumMg,
      });
    },
  );

  // 괄호 안은 버리기 전 값
  it.each([
    [1500, 75, 11.6, 1.6], // 11.67 · 1.67
    [2000, 100, 15.5, 2.2], // 15.56 · 2.22
    [2500, 125, 19.4, 2.7], // 19.44 · 2.78
    [3000, 150, 23.3, 3.3], // 23.33 · 3.33
  ] as const)(
    "%i kcal → 당류 %f · 포화지방 %f · 트랜스지방 %f",
    (band, sugarG, saturatedFatG, transFatG) => {
      expect(dailyReference("FEMALE", 40, band)).toMatchObject({
        sugarG,
        saturatedFatG,
        transFatG,
      });
    },
  );

  it("18세 이하는 포화지방 8%", () => {
    expect(dailyReference("MALE", 18, 2500).saturatedFatG).toBe(22.2);
    expect(dailyReference("MALE", 19, 2500).saturatedFatG).toBe(19.4);
  });
});
