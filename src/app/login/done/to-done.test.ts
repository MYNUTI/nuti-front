import { describe, expect, it } from "vitest";

import { doneSections, maskEmail, toDoneView } from "./to-done";

const base = {
  status: "SIGNED_IN" as const,
  provider: "KAKAO" as const,
  newUser: true,
  mergedRecordCount: 5,
  merged: {
    savedProducts: 2,
    goals: 1,
    history: 3,
    analysisRequests: 0,
    reports: 0,
  },
  user: {
    id: "1",
    email: "abcd@kakao.com",
    nickname: "뉴티",
    provider: "KAKAO" as const,
  },
};

describe("maskEmail", () => {
  it("앞 두 글자만 남긴다", () => {
    expect(maskEmail("abcd@kakao.com")).toBe("ab***@kakao.com");
    expect(maskEmail("a@x.com")).toBe("a***@x.com");
    expect(maskEmail("nope")).toBe("***");
  });
});

describe("toDoneView", () => {
  it("처음 가입은 옮김, 기록 수는 종류별", () => {
    expect(toDoneView(base)).toEqual({
      provider: "kakao",
      nickname: "뉴티",
      maskedEmail: "ab***@kakao.com",
      records: { recent: 3, saved: 2, requests: 0 },
      state: "moved",
    });
  });

  it("이미 가입한 계정은 합친 기록이 없어도 다시 로그인(returning)", () => {
    expect(toDoneView({ ...base, newUser: false }).state).toBe("returning");
    expect(
      toDoneView({
        ...base,
        newUser: false,
        mergedRecordCount: 0,
        merged: null,
      }).state,
    ).toBe("returning");
  });

  it("목표 · 제보만 옮겼으면 세 줄이 모두 0이라 empty", () => {
    expect(
      toDoneView({
        ...base,
        mergedRecordCount: 2,
        merged: {
          savedProducts: 0,
          goals: 1,
          history: 0,
          analysisRequests: 0,
          reports: 1,
        },
      }).state,
    ).toBe("empty");
  });

  it("사용자 정보가 없으면 닉네임 · 이메일을 비운다", () => {
    expect(toDoneView({ ...base, user: null })).toMatchObject({
      nickname: null,
      maskedEmail: null,
    });
  });
});

describe("doneSections", () => {
  const none = { recent: 0, saved: 0, requests: 0 };
  const some = { recent: 2, saved: 0, requests: 0 };
  it("기록이 있으면 줄과 부제를 보인다", () => {
    expect(doneSections("returning", some)).toEqual({
      records: true,
      subtitle: true,
    });
    expect(doneSections("moved", some)).toEqual({
      records: true,
      subtitle: true,
    });
  });
  it("이미 가입한 계정도 합친 기록이 없으면 「합쳤어요」 부제까지 숨긴다", () => {
    expect(doneSections("returning", none)).toEqual({
      records: false,
      subtitle: false,
    });
    expect(doneSections("empty", none)).toEqual({
      records: false,
      subtitle: false,
    });
  });
  it("옮기기 실패는 부제(실패 문장)만", () => {
    expect(doneSections("move-failed", some)).toEqual({
      records: false,
      subtitle: true,
    });
  });
});
