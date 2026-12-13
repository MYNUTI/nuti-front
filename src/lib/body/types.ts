/**
 * 몸 정보 API(`/me/body-profile`)의 DTO(서버 필드 그대로)와 화면 모델.
 * 기준: 백엔드 `origin/main` `e013826`의 `BodyProfileController` · `BodyProfileRequest` · `BodyProfileResponse` ·
 * `BodyProfileService`(v3 ACCT_010). 로그인하고 「몸 정보 수집 · 이용」에 동의한 계정만 쓸 수 있다(아니면 401 ·
 * 403 `BODY_CONSENT_REQUIRED`). 몸 정보는 계정에만 저장하고 기기에는 두지 않는다(2026-12-13 결정)
 */

export type Gender = "MALE" | "FEMALE";
export type ActivityLevel =
  "SEDENTARY" | "LOW_ACTIVE" | "ACTIVE" | "VERY_ACTIVE";

/** 점수에 쓰는 하루 칼로리 기준 네 단계. 저장 전이거나 지우면 2000 */
export type KcalBand = 1500 | 2000 | 2500 | 3000;

// ── DTO ──────────────────────────────────────────────────────────────────────

/** `GET` · `PUT` · `DELETE /me/body-profile`. 저장 전이면 `saved: false`, 값은 모두 null, `kcalBand` 2000 */
export type BodyProfileDto = {
  consented: boolean;
  saved: boolean;
  gender: Gender | null;
  birthYear: number | null;
  heightCm: number | null;
  weightKg: number | null;
  activityLevel: ActivityLevel | null;
  dailyKcal: number | null;
  kcalBand: KcalBand;
  /** 타임존 없는 KST(`yyyy-MM-ddTHH:mm:ss`). 저장 전이면 null */
  updatedAt: string | null;
};

/**
 * `PUT /me/body-profile` 요청. 하루 필요 칼로리는 기기가 계산해 보내고 서버는 가장 가까운 구간만 정한다.
 * 범위: 출생 연도 1900 ~ 만 14세가 되는 해(KST), 키 100~250, 체중 25~250, 칼로리 500~6000(벗어나면 400 `VALIDATION_FAILED`)
 */
export type BodyProfileRequestDto = {
  gender: Gender;
  birthYear: number;
  heightCm: number;
  weightKg: number;
  activityLevel: ActivityLevel;
  dailyKcal: number;
};

// ── 화면 모델 ────────────────────────────────────────────────────────────────

export type BodyValues = {
  gender: Gender;
  birthYear: number;
  heightCm: number;
  weightKg: number;
  activity: ActivityLevel;
};

/** 저장한 몸 정보. 저장 전이면 `values` · `dailyKcal`이 null */
export type BodyProfileState = {
  values: BodyValues | null;
  dailyKcal: number | null;
  kcalBand: KcalBand;
};

export type BodySaveInput = BodyValues & { dailyKcal: number };
