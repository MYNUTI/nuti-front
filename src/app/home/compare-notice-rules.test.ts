import { describe, expect, it } from "vitest";

import { compareNotice, NOTICE_AFTER_MS } from "./compare-notice-rules";

// 2026-11-24 12:00 한국 시간
const NOW = Date.UTC(2026, 10, 24, 3);
const HOUR = 60 * 60 * 1000;

describe("compareNotice", () => {
  it("비교함이 비었거나 담은 지 24시간이 안 됐으면 띄우지 않는다", () => {
    expect(compareNotice([], NOW, null)).toBeNull();
    expect(
      compareNotice(
        [{ addedAt: NOW - NOTICE_AFTER_MS + 1 }, { addedAt: NOW }],
        NOW,
        null,
      ),
    ).toBeNull();
  });

  it("가장 먼저 담은 제품이 24시간을 넘으면 개수와 함께 띄운다", () => {
    expect(
      compareNotice(
        [{ addedAt: NOW - HOUR }, { addedAt: NOW - 30 * HOUR }],
        NOW,
        null,
      ),
    ).toEqual({ count: 2 });
  });

  it("정확히 24시간이면 띄운다", () => {
    expect(
      compareNotice(
        [{ addedAt: NOW - NOTICE_AFTER_MS }, { addedAt: NOW }],
        NOW,
        null,
      ),
    ).not.toBeNull();
  });

  it("비교는 2개부터라 1개만 남았으면 띄우지 않는다", () => {
    expect(compareNotice([{ addedAt: NOW - 30 * HOUR }], NOW, null)).toBeNull();
  });

  it("띄운 뒤에는 그때 있던 제품이 남아 있는 한 다시 띄우지 않는다", () => {
    const seenAt = NOW - 2 * HOUR;
    expect(
      compareNotice(
        [{ addedAt: NOW - 30 * HOUR }, { addedAt: NOW - 28 * HOUR }],
        NOW,
        seenAt,
      ),
    ).toBeNull();
    // 가장 먼저 담은 제품을 빼도 같은 묶음이다
    expect(
      compareNotice(
        [{ addedAt: NOW - 28 * HOUR }, { addedAt: NOW - 26 * HOUR }],
        NOW,
        seenAt,
      ),
    ).toBeNull();
    // 띄운 뒤에 더 담아도 같은 묶음이다
    expect(
      compareNotice(
        [{ addedAt: NOW - 28 * HOUR }, { addedAt: NOW - HOUR }],
        NOW,
        seenAt,
      ),
    ).toBeNull();
  });

  it("비우고 새로 담은 묶음은 24시간 뒤 다시 띄운다", () => {
    expect(
      compareNotice(
        [{ addedAt: NOW - 25 * HOUR }, { addedAt: NOW - HOUR }],
        NOW,
        NOW - 30 * HOUR,
      ),
    ).not.toBeNull();
  });
});
