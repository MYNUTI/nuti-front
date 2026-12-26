import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { stubLocalStorage as stubStorage } from "@/test/browser";

const logEvent = vi.hoisted(() => vi.fn());
vi.mock("@/lib/logging/track", () => ({ logEvent }));

type Store = typeof import("./compare-store");

const item = (id: string) => ({ id, name: `제품 ${id}`, image: null });
// 저장된 모양(담은 시각 포함). 7일 보관 안에 들게 방금 담은 것으로 둔다
const stored = (id: string) => ({ ...item(id), addedAt: Date.now() });

// 모듈 안 캐시·대체 기억을 테스트마다 새로 시작한다
async function load(): Promise<Store> {
  vi.resetModules();
  return import("./compare-store");
}

beforeEach(() => {
  vi.stubGlobal("window", new EventTarget());
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("비교함 저장소", () => {
  it("담으면 담은 시각과 함께 저장소에 남는다", async () => {
    vi.useFakeTimers({ now: new Date("2026-11-21T09:00:00Z") });
    const map = stubStorage();
    const store = await load();
    expect(store.addToCompare(item("1"))).toBe("added");
    expect(store.readCompare().map((i) => i.id)).toEqual(["1"]);
    expect(JSON.parse(map.get("nuti_compare_v2")!)).toEqual([
      { ...item("1"), addedAt: Date.parse("2026-11-21T09:00:00Z") },
    ]);
  });

  it("담은 시각이 없는 옛 모양은 버린다", async () => {
    stubStorage({ nuti_compare_v2: JSON.stringify([item("1"), stored("2")]) });
    const store = await load();
    expect(store.readCompare().map((i) => i.id)).toEqual(["2"]);
  });

  it("담은 지 7일이 지난 제품은 빼고 읽고, 다음에 저장할 때 저장소에서도 빠진다", async () => {
    const DAY = 24 * 60 * 60 * 1000;
    const storage = stubStorage({
      nuti_compare_v2: JSON.stringify([
        { ...item("old"), addedAt: Date.now() - 7 * DAY },
        { ...item("new"), addedAt: Date.now() - 6 * DAY },
      ]),
    });
    const store = await load();
    expect(store.readCompare().map((i) => i.id)).toEqual(["new"]);
    store.addToCompare(item("3"));
    expect(
      JSON.parse(storage.get("nuti_compare_v2") ?? "[]").map(
        (i: { id: string }) => i.id,
      ),
    ).toEqual(["new", "3"]);
  });

  it("화면이 붙으면 7일이 지난 제품을 저장소에서 지우고 만료 이벤트를 한 번만 보낸다", async () => {
    logEvent.mockClear();
    const DAY = 24 * 60 * 60 * 1000;
    const storage = stubStorage({
      nuti_compare_v2: JSON.stringify([
        { ...item("old1"), addedAt: Date.now() - 8 * DAY },
        { ...item("old2"), addedAt: Date.now() - 7 * DAY },
        stored("new"),
      ]),
    });
    const store = await load();
    store.subscribeCompare(() => {});
    store.subscribeCompare(() => {});
    expect(
      JSON.parse(storage.get("nuti_compare_v2") ?? "[]").map(
        (i: { id: string }) => i.id,
      ),
    ).toEqual(["new"]);
    expect(logEvent.mock.calls).toEqual([
      ["compare_tray_expired", { props: { n_products: 2, restored: false } }],
    ]);
  });

  it("7일이 지난 제품만 남아도 비우면 저장소에서 지운다(로그아웃 · 탈퇴)", async () => {
    const storage = stubStorage({
      nuti_compare_v2: JSON.stringify([
        { ...item("old"), addedAt: Date.now() - 8 * 24 * 60 * 60 * 1000 },
      ]),
    });
    const store = await load();
    expect(store.readCompare()).toEqual([]);
    store.clearCompare();
    expect(storage.has("nuti_compare_v2")).toBe(false);
  });

  it("이미 담은 제품은 다시 담지 않는다", async () => {
    stubStorage();
    const store = await load();
    store.addToCompare(item("1"));
    expect(store.addToCompare(item("1"))).toBe("exists");
    expect(store.readCompare()).toHaveLength(1);
  });

  it("4개가 차면 담지 않고 full을 돌려준다", async () => {
    stubStorage();
    const store = await load();
    for (const id of ["1", "2", "3", "4"]) store.addToCompare(item(id));
    expect(store.addToCompare(item("5"))).toBe("full");
    expect(store.readCompare().map((i) => i.id)).toEqual(["1", "2", "3", "4"]);
  });

  it("빼면 나머지 순서를 지키고, 다 빼면 저장소에서 지운다", async () => {
    const map = stubStorage();
    const store = await load();
    for (const id of ["1", "2", "3"]) store.addToCompare(item(id));
    store.removeFromCompare("2");
    expect(store.readCompare().map((i) => i.id)).toEqual(["1", "3"]);
    store.removeFromCompare("1");
    store.removeFromCompare("3");
    expect(map.has("nuti_compare_v2")).toBe(false);
  });

  it("하나를 빼고 담으면 한 번만 알리고 뺀 자리 대신 끝에 담는다", async () => {
    vi.useFakeTimers({ now: 1000 });
    stubStorage();
    const store = await load();
    for (const id of ["1", "2", "3", "4"]) store.addToCompare(item(id));
    vi.setSystemTime(5000);
    const onChange = vi.fn();
    store.subscribeCompare(onChange);
    expect(store.replaceInCompare("2", item("5"))).toBe(true);
    expect(store.readCompare().map((i) => i.id)).toEqual(["1", "3", "4", "5"]);
    // 남은 제품은 원래 담은 시각 그대로, 새로 담은 제품만 지금 시각
    expect(store.readCompare().map((i) => i.addedAt)).toEqual([
      1000, 1000, 1000, 5000,
    ]);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("뺄 제품이 없거나 담을 제품이 이미 있으면 바꾸지 않는다", async () => {
    stubStorage();
    const store = await load();
    for (const id of ["1", "2"]) store.addToCompare(item(id));
    expect(store.replaceInCompare("9", item("5"))).toBe(false);
    expect(store.replaceInCompare("1", item("2"))).toBe(false);
    expect(store.readCompare().map((i) => i.id)).toEqual(["1", "2"]);
  });

  it("뺀 제품을 원래 자리와 담은 시각 그대로 되돌린다", async () => {
    vi.useFakeTimers({ now: 1000 });
    stubStorage();
    const store = await load();
    for (const id of ["1", "2", "3"]) store.addToCompare(item(id));
    const removed = store.readCompare()[1];
    store.removeFromCompare("2");
    vi.setSystemTime(9000);
    expect(store.restoreToCompare(removed, 1)).toBe(true);
    expect(store.readCompare().map((i) => i.id)).toEqual(["1", "2", "3"]);
    expect(store.readCompare()[1].addedAt).toBe(1000);
  });

  it("이미 있으면 되돌리지 않고 알리지도 않는다", async () => {
    stubStorage();
    const store = await load();
    for (const id of ["1", "2", "3"]) store.addToCompare(item(id));
    const onChange = vi.fn();
    store.subscribeCompare(onChange);
    expect(store.restoreToCompare(store.readCompare()[0], 2)).toBe(false);
    expect(store.readCompare().map((i) => i.id)).toEqual(["1", "2", "3"]);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("그 사이 꽉 찼으면 되돌리지 않고 알리지도 않는다", async () => {
    stubStorage();
    const store = await load();
    for (const id of ["1", "2", "3", "4"]) store.addToCompare(item(id));
    const onChange = vi.fn();
    store.subscribeCompare(onChange);
    expect(store.restoreToCompare({ ...item("5"), addedAt: 1 }, 0)).toBe(false);
    expect(store.readCompare().map((i) => i.id)).toEqual(["1", "2", "3", "4"]);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("비우면 저장소에서 지우고, 이미 비었으면 알리지 않는다", async () => {
    const map = stubStorage();
    const store = await load();
    for (const id of ["1", "2"]) store.addToCompare(item(id));
    const onChange = vi.fn();
    store.subscribeCompare(onChange);
    store.clearCompare();
    expect(map.has("nuti_compare_v2")).toBe(false);
    expect(store.readCompare()).toEqual([]);
    store.clearCompare();
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("내용이 바뀌지 않으면 같은 배열을 돌려준다", async () => {
    stubStorage();
    const store = await load();
    store.addToCompare(item("1"));
    expect(store.readCompare()).toBe(store.readCompare());
  });

  it.each([
    ["JSON이 아닌 값", "{"],
    ["배열이 아닌 값", '{"id":"1"}'],
  ])("저장된 값이 %s이면 빈 비교함으로 본다", async (_, raw) => {
    stubStorage({ nuti_compare_v2: raw });
    const store = await load();
    expect(store.readCompare()).toEqual([]);
  });

  it("모양이 틀린 줄·겹친 제품·넘친 개수는 걸러 읽는다", async () => {
    stubStorage({
      nuti_compare_v2: JSON.stringify([
        stored("1"),
        { id: 2 },
        stored("1"),
        stored("3"),
        stored("4"),
        stored("5"),
        stored("6"),
      ]),
    });
    const store = await load();
    expect(store.readCompare().map((i) => i.id)).toEqual(["1", "3", "4", "5"]);
  });

  it("바꾸면 같은 탭 구독자에게 알린다", async () => {
    stubStorage();
    const store = await load();
    const onChange = vi.fn();
    const unsubscribe = store.subscribeCompare(onChange);
    store.addToCompare(item("1"));
    expect(onChange).toHaveBeenCalledTimes(1);
    unsubscribe();
    store.removeFromCompare("1");
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("다른 탭에서 비교함을 바꾸면 알리고, 다른 키는 무시한다", async () => {
    stubStorage();
    const store = await load();
    const onChange = vi.fn();
    store.subscribeCompare(onChange);
    const storageEvent = (key: string | null) =>
      Object.assign(new Event("storage"), { key });
    window.dispatchEvent(storageEvent("other"));
    expect(onChange).not.toHaveBeenCalled();
    window.dispatchEvent(storageEvent("nuti_compare_v2"));
    window.dispatchEvent(storageEvent(null));
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it("저장에 실패하면 이 탭 안에서만 기억한다", async () => {
    vi.stubGlobal("localStorage", {
      getItem: () => null,
      setItem: () => {
        throw new Error("quota");
      },
      removeItem: () => undefined,
    });
    const store = await load();
    expect(store.addToCompare(item("1"))).toBe("added");
    expect(store.addToCompare(item("2"))).toBe("added");
    expect(store.readCompare().map((i) => i.id)).toEqual(["1", "2"]);
  });

  it("저장소를 아예 못 읽으면 빈 비교함으로 본다", async () => {
    vi.stubGlobal("localStorage", {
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
    const store = await load();
    expect(store.readCompare()).toEqual([]);
    expect(store.addToCompare(item("1"))).toBe("added");
    expect(store.readCompare().map((i) => i.id)).toEqual(["1"]);
  });
});
