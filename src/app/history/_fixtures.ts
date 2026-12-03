/*
 * 09단계 내 기록 임시 데이터. 4-1 최근 본 제품은 `GET /me/history`로 연결했다(12-12). 4-4 즐겨찾기 · 4-3 분석 요청은
 * 아직 이 값으로 그리고, 줄은 3-2 · 3-6 fixture 제품을 그대로 쓴다.
 */
import type { ProductCardInput } from "@/components/common/product-card";

import { FIXTURE_NO_SCORE } from "../contribute/_fixtures";
import { FIXTURE_PRODUCTS } from "../product/[id]/_fixtures";
import type { RequestItem } from "./requests";

/*
 * 4-4 즐겨찾기(【최종】 4-4 그림의 세 장, 즐겨찾기한 순서). 점수는 3-2 fixture와 맞추고 칩은 그림대로.
 * API 연결 때 `GET /me/saved-products`(`lib/saved`)로 바꾼다
 */
const SAVED: { id: string; tags: ProductCardInput["tags"] }[] = [
  {
    id: "5",
    tags: [
      { label: "고단백" },
      { label: "저당" },
      { label: "고포화지방", warn: true },
    ],
  },
  {
    id: "11",
    tags: [
      { label: "고단백" },
      { label: "저당" },
      { label: "고포화지방", warn: true },
    ],
  },
  { id: "4", tags: [{ label: "고단백" }, { label: "고칼로리", warn: true }] },
];

export function fixtureSaved(): ProductCardInput[] {
  return SAVED.map(({ id, tags }) => {
    const p = FIXTURE_PRODUCTS[id];
    return {
      id,
      brand: p.brand ?? "",
      name: p.name,
      image: p.image?.src ?? null,
      imageSize: p.image?.size ?? 400,
      score: p.score,
      band: p.band,
      tags,
    };
  });
}

/*
 * 4-3 분석 요청(【최종】 4-3 그림의 네 줄). 날짜는 그림 그대로. API 연결 때 `GET /me/contributions`로 바꾼다.
 * 미리 보기 주소 값 ?tab=requests&state=empty — 아직 없을 때(4-3e) · error — 불러오지 못했을 때
 */
export function fixtureRequests(): RequestItem[] {
  const p1 = FIXTURE_NO_SCORE.p1;
  const p2 = FIXTURE_NO_SCORE.p2;
  const p4 = FIXTURE_PRODUCTS["4"];
  return [
    {
      id: "r1",
      kind: "analysis",
      status: "FAILED",
      brand: p2.brand,
      name: p2.name,
      image: p2.image,
      sentAt: "2026-10-20T03:00:00Z",
      via: "photo",
      productId: null,
      query: "product=p2",
    },
    {
      id: "r2",
      kind: "analysis",
      status: "CHECKING",
      brand: p1.brand,
      name: p1.name,
      image: p1.image,
      sentAt: "2026-10-25T03:00:00Z",
      via: "values",
      productId: null,
      query: "product=p1",
    },
    {
      id: "r3",
      kind: "analysis",
      status: "ANALYZING",
      brand: null,
      name: "단백질 웨하스 초코",
      image: null,
      sentAt: "2026-10-22T03:00:00Z",
      via: "name",
      productId: null,
      query: "",
    },
    {
      id: "r4",
      kind: "correction",
      status: "DONE",
      brand: p4.brand,
      name: p4.name,
      image: p4.image?.src ?? null,
      sentAt: "2026-10-15T03:00:00Z",
      via: "values",
      productId: "4",
      query: "",
    },
  ];
}

/** 4-3e 「영양성분표가 필요한 제품」(많이 찾았지만 아직 점수가 없는 제품, `GET /analysis-requests/popular`) */
export function fixtureNeedsLabel() {
  return (["p1", "p2"] as const).map((id) => {
    const p = FIXTURE_NO_SCORE[id];
    return { id, brand: p.brand, name: p.name, image: p.image };
  });
}
