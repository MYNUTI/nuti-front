import { afterEach, describe, expect, it, vi } from "vitest";
import {
  firstRunElapsedMs,
  forgetOnboardingCompleted,
  isHomeGuideSeen,
  isOnboardingCompletedLocally,
  rememberFirstRun,
  rememberHomeGuideSeen,
  rememberOnboardingCompleted,
} from "@/lib/onboarding/storage";

function stubLocalStorage() {
  const store = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => store.set(key, value),
    removeItem: (key: string) => store.delete(key),
  });
}

describe("기기 온보딩 완료 기록", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("기억하면 완료이고, 잊으면 처음 실행 상태로 돌아간다", () => {
    stubLocalStorage();
    expect(isOnboardingCompletedLocally()).toBe(false);
    rememberOnboardingCompleted();
    expect(isOnboardingCompletedLocally()).toBe(true);
    forgetOnboardingCompleted();
    expect(isOnboardingCompletedLocally()).toBe(false);
  });

  it("localStorage 접근이 던져도 실패하지 않고 완료가 아닌 것으로 본다", () => {
    const blocked = () => {
      throw new DOMException("blocked", "SecurityError");
    };
    vi.stubGlobal("localStorage", {
      getItem: blocked,
      setItem: blocked,
      removeItem: blocked,
    });
    expect(isOnboardingCompletedLocally()).toBe(false);
    expect(() => rememberOnboardingCompleted()).not.toThrow();
    expect(() => forgetOnboardingCompleted()).not.toThrow();
  });
});

describe("2-1g 홈 가이드 본 기록", () => {
  afterEach(() => {
    forgetOnboardingCompleted();
    vi.unstubAllGlobals();
  });

  it("보면 다시 띄우지 않고, 계정 삭제로 처음 방문 상태가 되면 다시 띄운다", () => {
    stubLocalStorage();
    expect(isHomeGuideSeen()).toBe(false);
    rememberHomeGuideSeen();
    expect(isHomeGuideSeen()).toBe(true);
    forgetOnboardingCompleted();
    expect(isHomeGuideSeen()).toBe(false);
  });

  it("저장이 막혀도 이번 사용 동안은 본 것으로 기억한다", () => {
    const blocked = () => {
      throw new DOMException("blocked", "SecurityError");
    };
    vi.stubGlobal("localStorage", {
      getItem: blocked,
      setItem: blocked,
      removeItem: blocked,
    });
    expect(isHomeGuideSeen()).toBe(false);
    rememberHomeGuideSeen();
    expect(isHomeGuideSeen()).toBe(true);
  });
});

describe("첫 실행 시각", () => {
  afterEach(() => {
    forgetOnboardingCompleted();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("0-4가 처음 뜬 때부터 세고, 다시 떠도 처음 시각을 지킨다", () => {
    stubLocalStorage();
    vi.useFakeTimers();
    expect(firstRunElapsedMs()).toBeUndefined();
    expect(rememberFirstRun()).toBe(true);
    vi.advanceTimersByTime(3_000);
    expect(rememberFirstRun()).toBe(false);
    vi.advanceTimersByTime(2_000);
    expect(firstRunElapsedMs()).toBe(5_000);
    forgetOnboardingCompleted();
    expect(firstRunElapsedMs()).toBeUndefined();
  });

  it("기기 시계가 뒤로 갔으면 보내지 않는다", () => {
    stubLocalStorage();
    vi.useFakeTimers();
    rememberFirstRun();
    vi.setSystemTime(Date.now() - 1_000);
    expect(firstRunElapsedMs()).toBeUndefined();
  });

  it("저장이 막혀도 이번 사용 동안은 센다", () => {
    const blocked = () => {
      throw new DOMException("blocked", "SecurityError");
    };
    vi.stubGlobal("localStorage", {
      getItem: blocked,
      setItem: blocked,
      removeItem: blocked,
    });
    vi.useFakeTimers();
    rememberFirstRun();
    vi.advanceTimersByTime(1_000);
    expect(firstRunElapsedMs()).toBe(1_000);
  });
});
