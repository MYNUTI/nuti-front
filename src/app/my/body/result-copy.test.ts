import { describe, expect, it } from "vitest";

import { resultCopy } from "./result-copy";

describe("resultCopy", () => {
  it("2,500 · 3,000은 바뀌는 것 + 그대로인 것, 그 기준으로 보기", () => {
    const copy = resultCopy(2500, 2000);
    expect(copy.sections.map((s) => s.heading)).toEqual([
      "바뀌는 것",
      "그대로인 것",
    ]);
    expect(copy.sections[0].body).toContain("2,500kcal 기준으로 다시 계산해요");
    expect(copy.button).toBe("2,500kcal 기준으로 보기");
    expect(resultCopy(3000, 2000).button).toBe("3,000kcal 기준으로 보기");
  });

  it("기본 그대로 2,000이면 점수가 그대로라 한 구역 · 확인했어요", () => {
    const copy = resultCopy(2000, 2000);
    expect(copy.sections).toHaveLength(1);
    expect(copy.sections[0].heading).toBe("점수는 그대로예요");
    expect(copy.button).toBe("확인했어요");
  });

  it("다른 구간에서 2,000으로 고치면 점수가 바뀐다고 알린다", () => {
    for (const before of [1500, 2500, 3000] as const) {
      const copy = resultCopy(2000, before);
      expect(copy.sections.map((s) => s.heading)).toEqual([
        "바뀌는 것",
        "그대로인 것",
      ]);
      expect(copy.sections[0].body).toContain(
        "2,000kcal 기준으로 다시 계산해요",
      );
      expect(copy.button).toBe("2,000kcal 기준으로 보기");
    }
  });

  it("그대로인 것에 성분 계산을 넣지 않는다", () => {
    const keep = resultCopy(2500, 2000).sections[1].body;
    expect(keep).toContain("근육 증가 점수");
    expect(keep).not.toContain("나트륨");
  });

  it("어느 구간이든 영양성분 %와 아쉬운 점이 내 하루 기준으로 바뀐다고 알린다", () => {
    for (const band of [1500, 2000, 2500, 3000] as const) {
      const body = resultCopy(band, 2000).sections[0].body;
      expect(body).toMatch(/영양성분 %.*내 하루 기준/);
      expect(body).toContain("아쉬운 점");
    }
  });

  it("1,500은 점수가 낮아질 수 있다고 알린다", () => {
    const copy = resultCopy(1500, 2000);
    expect(copy.sections[0].body).toContain(
      "칼로리가 높은 제품의 점수가 낮아질 수 있어요",
    );
    expect(copy.button).toBe("1,500kcal 기준으로 보기");
  });
});
