import { describe, expect, it } from "vitest";

import { nextListPage } from "@/lib/api/list-page";

describe("nextListPage", () => {
  it("첫 페이지의 판 값을 이어 다음 페이지를 부른다", () => {
    expect(nextListPage({ snapshotId: 42, sortVersion: 2 }, 3)).toEqual({
      page: 3,
      snapshot: 42,
      sortVersion: 2,
    });
  });

  it("새벽 계산 판이 없으면 snapshot은 보내지 않는다", () => {
    expect(nextListPage({ snapshotId: null, sortVersion: 1 }, 1)).toEqual({
      page: 1,
      snapshot: undefined,
      sortVersion: 1,
    });
  });
});
