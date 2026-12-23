import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { watchDwell } from "@/lib/logging/dwell";

function stubPage(visibilityState: "visible" | "hidden") {
  const page = Object.assign(new EventTarget(), { visibilityState });
  const view = new EventTarget();
  vi.stubGlobal("document", page);
  vi.stubGlobal("window", view);
  return {
    set(next: "visible" | "hidden") {
      page.visibilityState = next;
      page.dispatchEvent(new Event("visibilitychange"));
    },
    fire: (type: "pagehide" | "pageshow") =>
      view.dispatchEvent(new Event(type)),
  };
}

describe("watchDwell", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("가려진 동안은 빼고, 돌아와 본 시간은 더해 그때까지의 합을 알린다", () => {
    const page = stubPage("visible");
    const report = vi.fn();
    const stop = watchDwell(report);

    vi.advanceTimersByTime(2_000);
    page.set("hidden");
    vi.advanceTimersByTime(60_000);
    page.set("visible");
    vi.advanceTimersByTime(1_500);
    stop();

    expect(report.mock.calls).toEqual([[2_000], [3_500]]);
  });

  it("떠날 때 두 이벤트가 이어 와도 한 번만 알리고, 되살아나면 이어서 센다", () => {
    const page = stubPage("visible");
    const report = vi.fn();
    const stop = watchDwell(report);

    vi.advanceTimersByTime(1_000);
    page.set("hidden");
    page.fire("pagehide");
    expect(report.mock.calls).toEqual([[1_000]]);

    page.set("visible");
    page.fire("pageshow");
    vi.advanceTimersByTime(500);
    page.fire("pagehide");
    stop();
    expect(report.mock.calls).toEqual([[1_000], [1_500]]);
  });

  it("한 번도 보이지 않았거나 멈춘 뒤에는 알리지 않는다", () => {
    const page = stubPage("hidden");
    const report = vi.fn();
    const stop = watchDwell(report);
    vi.advanceTimersByTime(5_000);
    stop();
    page.set("visible");
    vi.advanceTimersByTime(5_000);
    page.set("hidden");
    expect(report).not.toHaveBeenCalled();
  });
});
