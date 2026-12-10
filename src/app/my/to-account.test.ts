import { describe, expect, it } from "vitest";
import type { MeSummary } from "@/lib/me/types";

import { toAccount } from "./to-account";

const summary: MeSummary = {
  isLoggedIn: true,
  profile: { nickname: "뉴티", email: null, provider: "KAKAO" },
  goal: { goal: "WEIGHT_LOSS", label: "체중 감량" },
  recordCount: 0,
  contribution: { requestCount: 0, publishedCount: 0 },
  footerNotice: null,
};

describe("toAccount", () => {
  it("닉네임과 로그인한 곳을 계정 줄로 옮긴다", () => {
    expect(toAccount(summary)).toEqual({ nickname: "뉴티", provider: "kakao" });
  });

  it("서버가 로그인한 곳을 주지 않으면 null", () => {
    expect(
      toAccount({
        ...summary,
        profile: {
          nickname: "뉴티",
          email: null,
          // 백엔드 `MeService.summary`는 소셜 연결이 없으면 provider를 null로 준다(타입에는 없다)
          provider: null as unknown as "KAKAO",
        },
      }),
    ).toBe(null);
  });

  it("로그인하지 않았거나 보일 이름이 없는 곳(애플)이면 null", () => {
    expect(toAccount({ ...summary, isLoggedIn: false, profile: null })).toBe(
      null,
    );
    expect(
      toAccount({
        ...summary,
        profile: { nickname: "뉴티", email: null, provider: "APPLE" },
      }),
    ).toBe(null);
  });
});
