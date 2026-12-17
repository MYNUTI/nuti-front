import type { MetadataRoute } from "next";

import { getRankingCategories } from "@/lib/ranking/server";
import { SITE_URL } from "@/lib/seo";

// 순위가 열린 분류는 운영 중에 바뀌고, 빌드(CI)에서는 백엔드를 부를 수 없어 요청 때 만든다
export const dynamic = "force-dynamic";

const STATIC_PATHS = [
  "/home",
  "/about",
  "/intro",
  "/ranking",
  "/grade-guide",
  "/terms",
  "/privacy",
];

// TODO: 상품 상세는 전체 상품 ID를 주는 백엔드 API가 생기면 더한다
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { majors } = await getRankingCategories();
  const codes = majors
    .filter((major) => major.chips.length > 0)
    .flatMap((major) => [major.code, ...major.chips.map((chip) => chip.code)]);
  return [
    ...STATIC_PATHS,
    ...[...new Set(codes)].map(
      (code) => `/ranking/${encodeURIComponent(code)}`,
    ),
  ].map((path) => ({ url: `${SITE_URL}${path}` }));
}
