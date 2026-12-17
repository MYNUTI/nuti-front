import path from "node:path";
import sharp from "sharp";
import { expect, it } from "vitest";
import { OG_IMAGE, publicPage } from "@/lib/seo";

it("기본 공유 이미지가 등록된 크기의 PNG로 있다", async () => {
  const file = path.resolve(
    import.meta.dirname,
    "../../public",
    `.${OG_IMAGE.url}`,
  );
  const meta = await sharp(file).metadata();
  expect(meta.format).toBe("png");
  expect([meta.width, meta.height]).toEqual([OG_IMAGE.width, OG_IMAGE.height]);
});

it("공개 페이지는 색인을 풀고 대표 주소를 정한다", () => {
  expect(publicPage("/ranking", { title: "랭킹" })).toEqual({
    title: "랭킹",
    alternates: { canonical: "/ranking" },
    robots: { index: true, follow: true },
  });
});
