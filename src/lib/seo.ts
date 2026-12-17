import type { Metadata } from "next";

export const SITE_URL = "https://nutriuniv.co.kr";

export const SITE_DESCRIPTION =
  "편의점 · 마트 가공식품의 영양성분을 다이어트, 근육 증가 목표에 맞춰 100점 만점으로 보여 드려요.";

export const OG_IMAGE = {
  url: "/common/og.png",
  width: 1200,
  height: 630,
  alt: "마이뉴티",
} as const;

/**
 * 페이지가 `openGraph`를 정하면 레이아웃 값이 합쳐지지 않고 통째로 바뀌므로, 그런 페이지는 이 값을 펼쳐 쓴다.
 * 제목 · 설명은 비워 두면 Next가 그 페이지의 `title` · `description`으로 채운다
 */
export const BASE_OPEN_GRAPH = {
  type: "website",
  siteName: "마이뉴티",
  locale: "ko_KR",
  images: [OG_IMAGE],
} satisfies Metadata["openGraph"];

/**
 * 검색에 노출할 페이지의 메타데이터. 레이아웃 기본값이 noindex라 이 함수를 쓴 페이지만 색인된다.
 * `path`는 쿼리를 뺀 대표 주소다(`?sort=` · `?state=` 등이 따로 색인되지 않게 한다)
 */
export function publicPage(
  path: string,
  metadata: Pick<Metadata, "title" | "description" | "openGraph">,
): Metadata {
  return {
    ...metadata,
    alternates: { canonical: path },
    robots: { index: true, follow: true },
  };
}
