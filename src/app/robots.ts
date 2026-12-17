import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/seo";

// 색인 차단은 layout.tsx의 metadata.robots(기본 noindex)가 담당하고, 공개 페이지만 `publicPage`로 푼다.
// 여기서 Disallow로 막으면 크롤러가 noindex를 읽지 못해 기존 색인이 남는다.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
