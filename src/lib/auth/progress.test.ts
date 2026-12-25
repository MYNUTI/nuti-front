import { afterEach, describe, expect, it, vi } from "vitest";
import {
  beginLogin,
  takeLoginEntry,
  clearPendingSignup,
  markAdsNoticeShown,
  readPendingSignup,
  readSignedIn,
  savePendingSignup,
  saveSignedIn,
  takeLoginIntent,
  type PendingSignup,
} from "@/lib/auth/progress";

const signup: PendingSignup = {
  provider: "KAKAO",
  signupToken: "token",
  profile: { provider: "KAKAO", email: "ab@kakao.com", nickname: "뉴티" },
  receivedAt: 1_000,
};

function stubSessionStorage() {
  const map = new Map<string, string>();
  vi.stubGlobal("sessionStorage", {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
  });
  return map;
}

describe("가입 진행", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("30분 안에는 읽고, 지나면 null", () => {
    stubSessionStorage();
    savePendingSignup(signup);
    expect(readPendingSignup(1_000 + 29 * 60_000)).toEqual(signup);
    expect(readPendingSignup(1_000 + 30 * 60_000)).toBeNull();
  });

  it("지우면 null", () => {
    stubSessionStorage();
    savePendingSignup(signup);
    clearPendingSignup();
    expect(readPendingSignup(1_000)).toBeNull();
  });

  it("저장소를 못 쓰면 이 탭의 메모리에 둔다", () => {
    vi.stubGlobal("sessionStorage", {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
      removeItem: () => {
        throw new Error("blocked");
      },
    });
    saveSignedIn({
      status: "SIGNED_IN",
      provider: "NAVER",
      newUser: false,
      mergedRecordCount: 0,
      merged: null,
      user: null,
    });
    expect(readSignedIn()).toMatchObject({ provider: "NAVER" });
  });
});

function stubCookies() {
  const jar = new Map<string, string>();
  vi.stubGlobal("location", { protocol: "https:" });
  vi.stubGlobal("document", {
    get cookie() {
      return [...jar].map(([k, v]) => `${k}=${v}`).join("; ");
    },
    set cookie(value: string) {
      const [pair, ...attrs] = value.split(";").map((s) => s.trim());
      const [name, v] = pair.split("=");
      if (attrs.includes("Max-Age=0")) jar.delete(name);
      else jar.set(name, v);
    },
  });
  return jar;
}

describe("로그인 표식", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("이 브라우저에서 시작한 같은 소셜 · 같은 state만 통과하고 한 번만 쓴다", () => {
    stubCookies();
    beginLogin("KAKAO", "s1");
    expect(takeLoginIntent("KAKAO", "s1")).toBe(true);
    expect(takeLoginIntent("KAKAO", "s1")).toBe(false);
  });

  it("표식이 없거나 소셜 · state가 다르면 거절하고 표식을 지운다", () => {
    const jar = stubCookies();
    expect(takeLoginIntent("KAKAO", "s1")).toBe(false);
    beginLogin("NAVER", "s1");
    expect(takeLoginIntent("KAKAO", "s1")).toBe(false);
    expect(jar.size).toBe(0);
    beginLogin("KAKAO", "s1");
    expect(takeLoginIntent("KAKAO", "남이 보낸 state")).toBe(false);
    beginLogin("KAKAO", "s1");
    expect(takeLoginIntent("KAKAO", null)).toBe(false);
  });

  it("취소로 돌아와(소셜 · state를 몰라도) 표식을 지운다", () => {
    const jar = stubCookies();
    beginLogin("GOOGLE", "s1");
    expect(takeLoginIntent(null, null)).toBe(false);
    expect(jar.size).toBe(0);
  });

  it("시작한 곳은 한 번만 읽히고, 다른 곳에서 다시 시작하면 지워진다", () => {
    const jar = stubCookies();
    beginLogin("KAKAO", "s1", "notification_prompt");
    expect(takeLoginEntry()).toBe("notification_prompt");
    expect(takeLoginEntry()).toBeNull();
    beginLogin("KAKAO", "s2", "notification_prompt");
    beginLogin("KAKAO", "s3");
    expect(takeLoginEntry()).toBeNull();
    expect([...jar.keys()]).toEqual(["nuti_login"]);
  });

  it("표식은 10분짜리 쿠키다", () => {
    const set = vi.fn();
    vi.stubGlobal("location", { protocol: "https:" });
    vi.stubGlobal("document", {
      set cookie(value: string) {
        set(value);
      },
    });
    beginLogin("GOOGLE", "s1");
    expect(set).toHaveBeenCalledWith(
      "nuti_login=GOOGLE%3As1; Path=/; Max-Age=600; SameSite=lax; Secure",
    );
  });
});

describe("가입 토큰 만료 · 광고성 알림", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("만료된 가입 토큰은 읽을 때 지운다", () => {
    const map = stubSessionStorage();
    savePendingSignup(signup);
    expect(readPendingSignup(1_000 + 30 * 60_000)).toBeNull();
    expect(map.has("nuti_signup")).toBe(false);
  });

  it("광고성 알림을 띄운 뒤에는 표식을 끈다", () => {
    stubSessionStorage();
    saveSignedIn({
      status: "SIGNED_IN",
      provider: "KAKAO",
      newUser: true,
      mergedRecordCount: 0,
      merged: null,
      user: null,
      signup: { body: true, adsNotice: true },
    });
    markAdsNoticeShown();
    expect(readSignedIn()?.signup).toEqual({ body: true, adsNotice: false });
  });
});
