import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { stubLocalStorage } from "@/test/browser";

const logEvent = vi.hoisted(() => vi.fn());
vi.mock("@/lib/logging/track", () => ({ logEvent }));

const item = (id: string) => ({ id, name: `제품 ${id}`, image: null });
const event = (id: number, count: number, removed: boolean) => [
  "compare_add",
  {
    screen: "3-4",
    props: { product_id: id, n_products: count, removed },
  },
];

async function load(ids: string[]) {
  vi.resetModules();
  stubLocalStorage();
  const store = await import("./compare-store");
  ids.forEach((id) => store.addToCompare(item(id)));
  return import("./compare-log");
}

describe("replaceAndLog", () => {
  beforeEach(() => {
    logEvent.mockClear();
    vi.stubGlobal("window", new EventTarget());
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("뺀 제품(뺀 뒤의 수)과 담은 제품(담은 뒤의 수)을 한 건씩 보낸다", async () => {
    const { replaceAndLog } = await load(["1", "2", "3", "4"]);
    expect(replaceAndLog("3-4", "2", item("5"))).toBe(true);
    expect(logEvent.mock.calls).toEqual([
      event(2, 3, true),
      event(5, 4, false),
    ]);
  });

  it("뺄 제품이 이미 없고 자리가 났으면 담은 것만 보낸다", async () => {
    const { replaceAndLog } = await load(["1", "3"]);
    expect(replaceAndLog("3-4", "2", item("5"))).toBe(true);
    expect(logEvent.mock.calls).toEqual([event(5, 3, false)]);
  });

  it("이미 담겨 있거나 담지 못했으면 보내지 않는다", async () => {
    const { replaceAndLog } = await load(["1", "2", "3", "4"]);
    expect(replaceAndLog("3-4", "2", item("1"))).toBe(true);
    expect(replaceAndLog("3-4", "9", item("5"))).toBe(false);
    expect(logEvent).not.toHaveBeenCalled();
  });
});
