import type {
  BodyProfileDto,
  BodyProfileRequestDto,
  BodyProfileState,
  BodySaveInput,
} from "@/lib/body/types";

export function toBodyProfileState(dto: BodyProfileDto): BodyProfileState {
  const { gender, birthYear, heightCm, weightKg, activityLevel } = dto;
  const values =
    dto.saved &&
    gender &&
    birthYear !== null &&
    heightCm !== null &&
    weightKg !== null &&
    activityLevel
      ? { gender, birthYear, heightCm, weightKg, activity: activityLevel }
      : null;
  return {
    values,
    dailyKcal: values ? dto.dailyKcal : null,
    kcalBand: dto.kcalBand,
  };
}

export function toBodyProfileRequest(
  input: BodySaveInput,
): BodyProfileRequestDto {
  return {
    gender: input.gender,
    birthYear: input.birthYear,
    heightCm: input.heightCm,
    weightKg: input.weightKg,
    activityLevel: input.activity,
    dailyKcal: input.dailyKcal,
  };
}
