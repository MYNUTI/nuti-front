import { expect, it, vi } from "vitest";

import sitemap from "@/app/sitemap";

vi.mock("@/lib/ranking/server", () => ({
  getRankingCategories: async () => ({
    updatedAt: null,
    majors: [
      { code: "01", name: "음료", chips: [{ code: "0101", name: "두유" }] },
      { code: "02", name: "과자", chips: [] },
      { code: "03", name: "유제품", chips: [{ code: "0101", name: "두유" }] },
    ],
  }),
}));

it("순위가 열린 분류만 한 번씩 넣는다", async () => {
  const urls = (await sitemap()).map(({ url }) => url);
  expect(urls.filter((url) => url.includes("/ranking/"))).toEqual([
    "https://nutriuniv.co.kr/ranking/01",
    "https://nutriuniv.co.kr/ranking/0101",
    "https://nutriuniv.co.kr/ranking/03",
  ]);
});
