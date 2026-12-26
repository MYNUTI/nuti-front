import type { KcalBand } from "@/lib/body/types";

import { type BodyProfile, koreanYear } from "./body-input";

export type { KcalBand };

/*
 * 5-7b 하루 필요 칼로리(EER)와 점수 기준 구간. 백엔드는 기기가 계산한 값을 받아 구간만 정한다(BodyProfileService).
 * 산식은 기능명세 CORE_008 「하루 필요 칼로리 식」(2025 한국인 영양소 섭취기준)이다. 활동 계수는 체중 · 키 항에만 곱한다.
 *   EER = 상수 + 나이 계수 × 나이 + 활동 계수 × (체중 계수 × 체중 + 키 계수 × 키(m))
 * 백엔드 `EerCalculator`는 이전 영양정보에만 쓰는 옛 식이라 따르지 않는다.
 * 나이는 출생 연도만 받아 「한국 시간 올해 − 출생 연도」로 센다(【최종】 1998년생 → 2026년 28세).
 */

type Formula = {
  base: number;
  age: number;
  weight: number;
  height: number;
  activity: Record<BodyProfile["activity"], number>;
};

const ADULT: Record<BodyProfile["gender"], Formula> = {
  MALE: {
    base: 662,
    age: -9.53,
    weight: 15.91,
    height: 539.6,
    activity: {
      SEDENTARY: 1,
      LOW_ACTIVE: 1.11,
      ACTIVE: 1.25,
      VERY_ACTIVE: 1.48,
    },
  },
  FEMALE: {
    base: 354,
    age: -6.91,
    weight: 9.36,
    height: 726,
    activity: {
      SEDENTARY: 1,
      LOW_ACTIVE: 1.12,
      ACTIVE: 1.27,
      VERY_ACTIVE: 1.45,
    },
  },
};

const TEEN_MAX_AGE = 18;
// 상수의 25는 성장 추가 필요량
const TEEN: Record<BodyProfile["gender"], Formula> = {
  MALE: {
    base: 88.5 + 25,
    age: -61.9,
    weight: 26.7,
    height: 903,
    activity: {
      SEDENTARY: 1,
      LOW_ACTIVE: 1.13,
      ACTIVE: 1.26,
      VERY_ACTIVE: 1.42,
    },
  },
  FEMALE: {
    base: 135.3 + 25,
    age: -30.8,
    weight: 10,
    height: 934,
    activity: {
      SEDENTARY: 1,
      LOW_ACTIVE: 1.16,
      ACTIVE: 1.31,
      VERY_ACTIVE: 1.56,
    },
  },
};

/** 점수에 쓰는 하루 칼로리 기준 네 단계 */
export const KCAL_BANDS = [
  1500, 2000, 2500, 3000,
] as const satisfies readonly KcalBand[];

export function ageOf(profile: BodyProfile, now = new Date()) {
  return koreanYear(now) - profile.birthYear;
}

/** 하루 필요 칼로리. 10kcal 단위로 반올림한다(메모). 계정에 보내는 `dailyKcal`도 이 값 */
export function estimateDailyKcal(profile: BodyProfile, now = new Date()) {
  const age = ageOf(profile, now);
  const formula = (age <= TEEN_MAX_AGE ? TEEN : ADULT)[profile.gender];
  const eer =
    formula.base +
    formula.age * age +
    formula.activity[profile.activity] *
      (formula.weight * profile.weightKg +
        formula.height * (profile.heightCm / 100));
  // 1745가 1744.999…로 계산돼 내려가지 않게 부동소수점 오차를 먼저 없앤다
  return Math.round(Number((eer / 10).toFixed(6))) * 10;
}

/** 가장 가까운 기준. 가운데(1,750 · 2,250 · 2,750)는 위로, 범위 밖은 끝 값(백엔드 `toBand`와 같음) */
export function toKcalBand(kcal: number): KcalBand {
  if (kcal <= 1500) return 1500;
  if (kcal >= 3000) return 3000;
  return KCAL_BANDS[Math.floor((kcal - 1500) / 500 + 0.5)];
}

// 백엔드 `PUT /me/body-profile`이 받는 하루 칼로리 범위(`BodyProfileService`)
const SAVE_KCAL = { min: 500, max: 6000 };

/**
 * 계정에 보낼 하루 칼로리. 극단 입력이면 계산값이 약 400–11,930kcal까지 나와 서버 범위(500–6,000)로 자른다. 점수 기준은
 * 1,500–3,000 네 단계 중 가장 가까운 값이라 잘라도 같다(UI 플랜 남은 질문 87, 2026-12-13 결정)
 */
export function toSavedDailyKcal(kcal: number) {
  return Math.min(Math.max(kcal, SAVE_KCAL.min), SAVE_KCAL.max);
}
