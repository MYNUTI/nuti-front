import axios from "axios";
import { describe, expect, it } from "vitest";
import { fetchHistory } from "@/lib/history/api";
import { mockAdapter, success } from "@/test/http";
import { productCardDto } from "@/test/product";

function client(data: unknown) {
  const mock = mockAdapter(() => success(data));
  return { http: axios.create({ adapter: mock.adapter }), ...mock };
}

const empty = {
  goal: "WEIGHT_LOSS",
  kcalBand: 2000,
  grades: [],
  total: 0,
  page: 0,
  size: 20,
  hasNext: false,
  items: [],
};

describe("최근 본 제품 API", () => {
  it("목표 · page · size를 보내고 거른 등급이 없으면 grade를 뺀다", async () => {
    const { http, requests } = client(empty);
    await fetchHistory(http, {
      goal: "MUSCLE_GAIN",
      grades: [],
      page: 0,
      size: 20,
    });
    expect(http.getUri(requests[0])).toBe(
      "/me/history?goal=MUSCLE_GAIN&page=0&size=20",
    );
  });

  it("등급 여러 개는 grade를 되풀이해 보낸다", async () => {
    const { http, requests } = client(empty);
    await fetchHistory(http, {
      goal: "WEIGHT_LOSS",
      grades: ["C", "NONE"],
      page: 1,
      size: 20,
    });
    expect(http.getUri(requests[0])).toBe(
      "/me/history?goal=WEIGHT_LOSS&page=1&size=20&grade=C&grade=NONE",
    );
  });

  it("응답을 화면 모양으로 바꾼다", async () => {
    const { http } = client({
      ...empty,
      total: 1,
      items: [
        {
          product: productCardDto({ productId: 9 }),
          viewedAt: "2026-12-03T00:30:00",
          source: "SEARCH",
          viewCount: 2,
        },
      ],
    });
    await expect(
      fetchHistory(http, {
        goal: "WEIGHT_LOSS",
        grades: [],
        page: 0,
        size: 20,
      }),
    ).resolves.toMatchObject({
      total: 1,
      hasNext: false,
      items: [{ product: { id: "9" }, viewedAt: "2026-12-03T00:30:00+09:00" }],
    });
  });
});
