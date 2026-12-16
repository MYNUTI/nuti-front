import { describe, expect, it } from "vitest";

import { toProductCard } from "@/lib/product/mapper";
import type { ProductState } from "@/lib/product/types";
import { productCardDto } from "@/test/product";

import {
  isSearchable,
  onlyScoreExcluded,
  MAX_RESTORE_PAGES,
  PAGE_SIZE,
  readResultParams,
} from "./result-params";

const read = (query: string) => {
  const params = new URLSearchParams(query);
  return readResultParams((name) => params.get(name));
};

describe("readResultParams", () => {
  it("값이 없거나 틀리면 기본(추천순 · 12개)", () => {
    expect(read("")).toEqual({ sort: "recommended", shown: PAGE_SIZE });
    expect(read("sort=SCORE&n=abc")).toEqual({
      sort: "recommended",
      shown: PAGE_SIZE,
    });
    expect(read("n=-24")).toEqual({ sort: "recommended", shown: PAGE_SIZE });
  });

  it("추천순 · 인기순 · 점수 높은 순도 주소로 되살린다", () => {
    expect(read("sort=popular").sort).toBe("popular");
    expect(read("sort=score").sort).toBe("score");
  });

  it("정렬과 불러온 개수(12의 배수로 올림)를 읽는다", () => {
    expect(read("sort=calories&n=24")).toEqual({ sort: "calories", shown: 24 });
    expect(read("sort=sugar&n=13")).toEqual({ sort: "sugar", shown: 24 });
  });

  it("되살리는 개수는 상한(페이지 수)을 넘지 않는다", () => {
    expect(read("n=100000").shown).toBe(MAX_RESTORE_PAGES * PAGE_SIZE);
  });
});

describe("isSearchable", () => {
  it("글자나 숫자가 하나라도 있어야 서버에 보낸다", () => {
    expect(isSearchable("두유")).toBe(true);
    expect(isSearchable("~2%")).toBe(true);
    expect(isSearchable("protein!")).toBe(true);
    expect(isSearchable("!!!")).toBe(false);
    expect(isSearchable("~ ~")).toBe(false);
  });
});

describe("onlyScoreExcluded", () => {
  const card = (state: ProductState) =>
    toProductCard(productCardDto({ goals: [], state }));

  it("맨 위 고정 칸을 포함해 모두 점수를 매기지 않는 종류일 때만 참", () => {
    expect(
      onlyScoreExcluded({
        pinned: card("SCORE_EXCLUDED"),
        items: [card("SCORE_EXCLUDED")],
      }),
    ).toBe(true);
    expect(
      onlyScoreExcluded({
        pinned: card("ANALYZED"),
        items: [card("SCORE_EXCLUDED")],
      }),
    ).toBe(false);
  });

  it("섞여 있거나 비어 있으면 거짓", () => {
    expect(
      onlyScoreExcluded({
        pinned: null,
        items: [card("SCORE_EXCLUDED"), card("NO_SCORE")],
      }),
    ).toBe(false);
    expect(onlyScoreExcluded({ pinned: null, items: [] })).toBe(false);
  });
});
