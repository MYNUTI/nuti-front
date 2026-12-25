import { afterEach, describe, expect, it, vi } from "vitest";

import { visitSource } from "./source";

function open(search: string, referrer: string) {
  vi.stubGlobal("window", {
    location: { search, hostname: "nutriuniv.co.kr" },
  });
  vi.stubGlobal("document", { referrer });
}

describe("visitSource", () => {
  afterEach(() => vi.unstubAllGlobals());

  it.each([
    ["?utm_source=instagram", "https://l.instagram.com/x", "instagram"],
    ["", "https://search.naver.com/search?query=비밀", "search.naver.com"],
    ["", "https://nutriuniv.co.kr/about", "direct"],
    ["", "", "direct"],
  ])("주소 %s · 전 화면 %s → %s", (search, referrer, source) => {
    open(search, referrer);
    expect(visitSource()).toBe(source);
  });
});
