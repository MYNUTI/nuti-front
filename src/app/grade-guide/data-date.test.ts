import { describe, expect, it } from "vitest";

import { formatDataDate } from "./data-date";

describe("formatDataDate", () => {
  it("서버 형식(시간대 없는 한국 시각)은 기기 시간대와 상관없이 그날", () => {
    // 테스트는 TZ=UTC(vitest.config.mts)라 기기 시간대로 읽으면 19일이 된다
    expect(formatDataDate("2026-12-18T20:00:00")).toBe("2026. 12. 18.");
    expect(formatDataDate("2026-12-18T00:00:00")).toBe("2026. 12. 18.");
  });

  it("시간대가 붙어 와도 한국 날짜로", () => {
    // UTC로는 17일 밤이지만 한국은 18일
    expect(formatDataDate("2026-12-17T16:00:00Z")).toBe("2026. 12. 18.");
    expect(formatDataDate("2026-12-18T20:00:00+09:00")).toBe("2026. 12. 18.");
  });

  it("날짜가 아니면 null", () => {
    expect(formatDataDate("어제")).toBeNull();
    expect(formatDataDate("")).toBeNull();
    expect(formatDataDate("2026-13-01T00:00:00")).toBeNull();
  });
});
