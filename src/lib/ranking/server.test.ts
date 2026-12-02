import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/errors";
import { serverApi } from "@/lib/api/server";
import { getRankingTop } from "@/lib/ranking/server";
import { failure, mockAdapter, success, type Reply } from "@/test/http";
import { productCardDto } from "@/test/product";

vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => undefined }),
}));

const originalAdapter = serverApi.defaults.adapter;

function useAdapter(handler: () => Reply) {
  const mock = mockAdapter(handler);
  serverApi.defaults.adapter = mock.adapter;
  return mock;
}

const rankingDto = {
  category: {
    code: "0703",
    name: "닭가슴살",
    majorCode: "07",
    majorName: "고기·햄·달걀",
  },
  goal: "MUSCLE_GAIN",
  kcalBand: 2000,
  sort: "SCORE",
  sortLabel: "점수 높은 순",
  coverage: { total: 142, analyzed: 137, updatedAt: "2026-10-18T03:00:00" },
  total: 137,
  page: 0,
  size: 3,
  hasNext: true,
  items: [{ rank: 1, product: productCardDto() }],
};

describe("getRankingTop", () => {
  afterEach(() => {
    serverApi.defaults.adapter = originalAdapter;
  });

  it("그 분류 · 목표의 첫 페이지를 크기만큼 불러 제품만 돌려준다", async () => {
    const { requests } = useAdapter(() => success(rankingDto));
    const items = await getRankingTop("0703", "MUSCLE_GAIN", 3);
    expect(requests[0].url).toBe("/rankings");
    expect(requests[0].params).toMatchObject({
      category: "0703",
      goal: "MUSCLE_GAIN",
      page: 0,
      size: 3,
    });
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ rank: 1 });
  });

  it.each(["RANKING_NOT_OPEN", "RESOURCE_NOT_FOUND"])(
    "순위를 볼 수 없는 분류(404 %s)는 빈 목록이다",
    async (code) => {
      useAdapter(() => failure(404, code));
      await expect(getRankingTop("0703", "WEIGHT_LOSS", 3)).resolves.toEqual(
        [],
      );
    },
  );

  it("그 밖의 실패는 그대로 reject한다", async () => {
    useAdapter(() => failure(500, "INTERNAL_SERVER_ERROR"));
    await expect(
      getRankingTop("0703", "WEIGHT_LOSS", 3),
    ).rejects.toBeInstanceOf(ApiError);
  });
});
