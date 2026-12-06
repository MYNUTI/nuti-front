import { describe, expect, it } from "vitest";

import { createViewTimer } from "@/lib/logging/use-result-view-log";

describe("결과 화면 보인 시간(result_view dwell_ms · SRCH_010)", () => {
  it("보인 채 떠나면 연 뒤 지난 시간을 준다", () => {
    const timer = createViewTimer(1000, true);
    timer.hide(5000);
    expect(timer.take(5000)).toBe(4000);
  });

  it("가려진 동안은 빼고, 돌아와 본 시간은 더한다", () => {
    // 2초 보고 → 앱을 가림(이때 2초를 보냄) → 5분 뒤 돌아와 2초 더 봄 → 떠남(합 4초를 다시 보냄)
    const timer = createViewTimer(0, true);
    timer.hide(2000);
    expect(timer.take(2000)).toBe(2000);
    timer.show(302_000);
    timer.hide(304_000);
    expect(timer.take(304_000)).toBe(4000);
  });

  it("앞서 보낸 뒤로 늘어난 시간이 없으면 다시 보내지 않는다", () => {
    // 가려질 때 보내고, 그대로 창이 닫혀(pagehide · 화면 정리) 또 부르는 경우
    const timer = createViewTimer(0, true);
    timer.hide(3000);
    expect(timer.take(3000)).toBe(3000);
    timer.hide(9000);
    expect(timer.take(9000)).toBeNull();
  });

  it("가려진 채 열렸으면 보일 때부터 잰다", () => {
    const timer = createViewTimer(0, false);
    timer.show(10_000);
    timer.hide(13_500);
    expect(timer.take(13_500)).toBe(3500);
  });

  it("한 번도 보이지 않고 떠나면 0을 한 번 준다(서버가 3초 미만으로 거른다)", () => {
    const timer = createViewTimer(0, false);
    expect(timer.take(5000)).toBe(0);
    expect(timer.take(6000)).toBeNull();
  });
});
