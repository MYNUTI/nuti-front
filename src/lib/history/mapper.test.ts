import { describe, expect, it } from "vitest";
import { toKstIso } from "@/lib/history/mapper";

describe("toKstIso", () => {
  it("타임존 없는 서버 시각에 한국 시각을 붙인다", () => {
    expect(toKstIso("2026-12-03T00:30:00")).toBe("2026-12-03T00:30:00+09:00");
    // 한국 자정 30분은 UTC로 전날이다. 어느 시간대에서 읽어도 같은 때가 된다
    expect(new Date(toKstIso("2026-12-03T00:30:00")).toISOString()).toBe(
      "2026-12-02T15:30:00.000Z",
    );
  });

  it("이미 타임존이 있으면 그대로 둔다", () => {
    expect(toKstIso("2026-12-03T00:30:00Z")).toBe("2026-12-03T00:30:00Z");
    expect(toKstIso("2026-12-03T00:30:00+09:00")).toBe(
      "2026-12-03T00:30:00+09:00",
    );
  });
});
