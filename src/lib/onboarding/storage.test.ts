import { afterEach, describe, expect, it, vi } from "vitest";
import {
  forgetOnboardingCompleted,
  isHomeGuideSeen,
  isOnboardingCompletedLocally,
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
