import { describe, expect, it } from "vitest";
import type { RankedProduct } from "@/lib/ranking/types";

import { toSimilar } from "./to-similar";

function ranked(overrides: Partial<RankedProduct> = {}): RankedProduct {
  return {
    id: "11",
    rank: 1,
    name: "하이프로틴바",
    brand: "마이프로틴",
    imageUrl: "https://img.example.com/11.png",
    score: { value: 89.6, band: 1 },
    tags: [
      { label: "단백질이 많아요", warn: false },
      { label: "당류가 적어요", warn: false },
    ],
    sortText: null,
    ...overrides,
  };
}

describe("toSimilar", () => {
  it("점수는 반올림하고 이름 아래 줄은 태그 첫 글이다", () => {
    expect(toSimilar([ranked()])).toEqual([
      {
        id: "11",
        brand: "마이프로틴",
        name: "하이프로틴바",
        image: "https://img.example.com/11.png",
        score: { value: 90, band: 1 },
        meta: "단백질이 많아요",
      },
    ]);
  });

  it("태그가 없으면 이름 아래 줄을 뺀다", () => {
    expect(toSimilar([ranked({ tags: [] })])[0].meta).toBeNull();
  });

  it("그 목표 점수가 없는 줄은 뺀다", () => {
    expect(
      toSimilar([ranked({ score: null }), ranked({ id: "12" })]).map(
        (p) => p.id,
      ),
    ).toEqual(["12"]);
  });
});
