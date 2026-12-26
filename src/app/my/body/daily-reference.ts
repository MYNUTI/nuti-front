import type { Gender, KcalBand } from "@/lib/body/types";

/*
 * 5-7b 「내 하루 기준」 값(기능명세 CORE_008 「내 하루 기준」 표 · 2025 한국인 영양소 섭취기준).
 * 저장하기 전에 보여 줘야 하고 몸 정보 응답에도 이 값이 없어, 결과 화면의 %를 계산하는 백엔드
 * `DailyReference.personal`을 그대로 옮겼다. 백엔드 표가 바뀌면 여기도 같이 바꾼다
 */

export type DailyReference = {
  proteinG: number;
  fiberG: number;
  sugarG: number;
  saturatedFatG: number;
  transFatG: number;
  sodiumMg: number;
};

/** 「미만」으로 적는 값은 넘지 않게 소수 한 자리에서 버린다(19.44 → 19.4) */
const underGrams = (kcal: number, percent: number) =>
  Math.floor((kcal * percent) / 90) / 10;

export function dailyReference(
  gender: Gender,
  age: number,
  band: KcalBand,
): DailyReference {
  const male = gender === "MALE";
  return {
    proteinG: male ? (age <= 14 || age >= 50 ? 60 : 65) : age <= 29 ? 55 : 50,
    fiberG: male ? (age <= 18 ? 25 : 30) : age <= 49 ? 20 : 25,
    sugarG: (band * 0.2) / 4,
    saturatedFatG: underGrams(band, age <= 18 ? 8 : 7),
    transFatG: underGrams(band, 1),
    sodiumMg: age <= 64 ? 2300 : age <= 74 ? 1900 : 1800,
  };
}
