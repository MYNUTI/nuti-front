import { beforeEach, describe, expect, it, vi } from "vitest";

let entry: typeof import("./entry");

beforeEach(async () => {
  vi.resetModules();
  entry = await import("./entry");
});

describe("entryOf", () => {
  it("주소로 바로 열면 direct", () => {
    expect(entry.entryOf("/ranking/0101")).toBe("direct");
    entry.trackPath("/ranking/0101");
    expect(entry.entryOf("/ranking/0101")).toBe("direct");
  });

  it.each([
    ["/home", "home"],
    ["/search", "search"],
    ["/product/5", "result"],
    ["/product/5/better", "result"],
    ["/ranking/0102", "ranking"],
    ["/my/goal", "my"],
    ["/scan", "other"],
  ])("%s에서 오면 %s", (from, expected) => {
    entry.trackPath(from);
    // 화면의 effect가 먼저 도는 때와 나중에 도는 때
    expect(entry.entryOf("/ranking/0101")).toBe(expected);
    entry.trackPath("/ranking/0101");
    expect(entry.entryOf("/ranking/0101")).toBe(expected);
  });

  it("뒤로 돌아온 것은 새로 연 것이 아니다", () => {
    entry.trackPath("/ranking/0101");
    entry.trackPath("/product/5");
    entry.trackReturn("/ranking/0101");
    expect(entry.entryOf("/ranking/0101")).toBeNull();
    entry.trackPath("/ranking/0101");
    expect(entry.entryOf("/ranking/0101")).toBeNull();
    entry.trackPath("/ranking/0102");
    expect(entry.entryOf("/ranking/0102")).toBe("ranking");
  });

  it("경로가 그대로인 뒤로 가기는 다음 이동에 영향이 없다", () => {
    entry.trackPath("/home");
    entry.trackReturn("/home");
    expect(entry.entryOf("/ranking")).toBe("home");
  });

  it("하단 탭이 거쳐 가는 /ranking은 들어온 화면이 아니다", () => {
    entry.trackPath("/home");
    entry.passThrough("/ranking");
    entry.trackPath("/ranking");
    expect(entry.entryOf("/ranking/0101")).toBe("home");
    entry.trackPath("/ranking/0101");
    expect(entry.entryOf("/ranking/0101")).toBe("home");
    entry.trackPath("/ranking/0102");
    expect(entry.entryOf("/ranking/0102")).toBe("ranking");
  });

  it("불러오는 화면이 먼저 떠 passThrough가 늦게 와도 같다", () => {
    entry.trackPath("/home");
    entry.trackPath("/ranking");
    entry.passThrough("/ranking");
    entry.trackPath("/ranking/0101");
    expect(entry.entryOf("/ranking/0101")).toBe("home");
  });

  it("넘기는 중 뒤로 가도 다음 /ranking은 정상으로 센다", () => {
    entry.trackPath("/search");
    entry.passThrough("/ranking");
    entry.trackPath("/ranking");
    entry.trackReturn("/search");
    entry.trackPath("/search");
    entry.trackPath("/ranking");
    expect(entry.entryOf("/ranking")).toBe("search");
    entry.trackPath("/ranking/0101");
    expect(entry.entryOf("/ranking/0101")).toBe("ranking");
  });

  it("뒤로 갔다가 화면이 바뀌기 전에 앞으로 오면 다음 이동을 센다", () => {
    entry.trackPath("/ranking/0101");
    entry.trackPath("/product/5");
    entry.trackReturn("/ranking/0101");
    entry.trackReturn("/product/5");
    entry.trackPath("/ranking/0102");
    expect(entry.entryOf("/ranking/0102")).toBe("result");
  });
});
