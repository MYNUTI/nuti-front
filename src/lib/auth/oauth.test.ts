import { describe, expect, it } from "vitest";
import { authorizeUrl, toOAuthProvider } from "@/lib/auth/oauth";

function query(url: string | null) {
  return Object.fromEntries(new URL(url!).searchParams);
}

describe("authorizeUrl", () => {
  it("돌아올 주소는 소셜마다 백엔드 콜백이다", () => {
    expect(query(authorizeUrl("KAKAO", { clientId: "k", state: "s" }))).toEqual(
      {
        client_id: "k",
        redirect_uri: "https://api.nutriuniv.co.kr/auth/oauth/kakao",
        response_type: "code",
        state: "s",
      },
    );
  });

  it("세 소셜 모두 state를 싣고, 구글은 scope를 붙인다", () => {
    expect(
      query(authorizeUrl("NAVER", { clientId: "n", state: "abc" })),
    ).toMatchObject({
      redirect_uri: "https://api.nutriuniv.co.kr/auth/oauth/naver",
      state: "abc",
    });
    const google = authorizeUrl("GOOGLE", { clientId: "g", state: "s" })!;
    expect(
      google.startsWith("https://accounts.google.com/o/oauth2/v2/auth?"),
    ).toBe(true);
    expect(query(google)).toMatchObject({ scope: "email profile", state: "s" });
  });

  it("앱 ID가 없으면 null", () => {
    expect(authorizeUrl("KAKAO", { clientId: "", state: "s" })).toBeNull();
  });
});

describe("toOAuthProvider", () => {
  it("백엔드가 넘긴 대문자 값만 받는다", () => {
    expect(toOAuthProvider("KAKAO")).toBe("KAKAO");
    expect(toOAuthProvider("kakao")).toBeNull();
    expect(toOAuthProvider("APPLE")).toBeNull();
    expect(toOAuthProvider(null)).toBeNull();
  });
});
