import axios from "axios";
import { describe, expect, it } from "vitest";
import { fetchBodyProfile, putBodyProfile } from "@/lib/body/api";
import { mockAdapter, success } from "@/test/http";

function client(data: unknown) {
  const mock = mockAdapter(() => success(data));
  return { http: axios.create({ adapter: mock.adapter }), ...mock };
}

const saved = {
  consented: true,
  saved: true,
  gender: "MALE",
  birthYear: 1998,
  heightCm: 175.5,
  weightKg: 70,
  activityLevel: "LOW_ACTIVE",
  dailyKcal: 2570,
  kcalBand: 2500,
  updatedAt: "2026-12-13T10:00:00",
};

describe("몸 정보 API", () => {
  it("저장한 몸 정보를 화면 모델로 바꾼다", async () => {
    const { http, requests } = client(saved);
    await expect(fetchBodyProfile(http)).resolves.toEqual({
      values: {
        gender: "MALE",
        birthYear: 1998,
        heightCm: 175.5,
        weightKg: 70,
        activity: "LOW_ACTIVE",
      },
      dailyKcal: 2570,
      kcalBand: 2500,
    });
    expect(requests[0].url).toBe("/me/body-profile");
  });

  it("저장 전이면 값이 없고 기본 구간 2000", async () => {
    const { http } = client({
      consented: true,
      saved: false,
      gender: null,
      birthYear: null,
      heightCm: null,
      weightKg: null,
      activityLevel: null,
      dailyKcal: null,
      kcalBand: 2000,
      updatedAt: null,
    });
    await expect(fetchBodyProfile(http)).resolves.toEqual({
      values: null,
      dailyKcal: null,
      kcalBand: 2000,
    });
  });

  it("저장은 활동량을 서버 이름(activityLevel)으로, 기기가 계산한 칼로리와 함께 PUT으로 보낸다", async () => {
    const { http, requests } = client(saved);
    await putBodyProfile(http, {
      gender: "MALE",
      birthYear: 1998,
      heightCm: 175.5,
      weightKg: 70,
      activity: "LOW_ACTIVE",
      dailyKcal: 2570,
    });
    expect(requests[0]).toMatchObject({
      method: "put",
      url: "/me/body-profile",
    });
    expect(JSON.parse(requests[0].data as string)).toEqual({
      gender: "MALE",
      birthYear: 1998,
      heightCm: 175.5,
      weightKg: 70,
      activityLevel: "LOW_ACTIVE",
      dailyKcal: 2570,
    });
  });
});
