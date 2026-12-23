import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { readServerDeviceGoal } from "@/lib/goal/device.server";
import { getRankingCategories } from "@/lib/ranking/server";
import { publicPage } from "@/lib/seo";

import { findMajor, majorOf } from "../model";
import { parseRankingSort } from "../format";
import { RankingList } from "../ranking-list";
import { RankingMajorAll } from "../ranking-major";

export async function generateMetadata({
  params,
}: PageProps<"/ranking/[code]">): Promise<Metadata> {
  const { code } = await params;
  const { majors } = await getRankingCategories();
  const major = findMajor(majors, code);
  const name =
    major?.name ??
    majorOf(majors, code)?.chips.find((c) => c.code === code)?.name;
  if (!name) return { title: "랭킹" };
  // 순위가 열리지 않은 대분류는 빈 화면이라 색인하지 않는다(sitemap과 같은 기준)
  if (major?.chips.length === 0) return { title: `${name} 랭킹` };
  return publicPage(`/ranking/${encodeURIComponent(code)}`, {
    title: `${name} 랭킹`,
    description: `${name} 제품의 영양성분 점수 순위예요. 다이어트 · 근육 증가 목표에 맞는 제품을 찾아보세요.`,
  });
}

/*
 * 2-2 점수 순위. `code`가 대분류 코드(2자리)면 대분류 전체, 칩 코드면 중분류 하나 + 정렬 고르기 시트
 * (API도 필터 시트의 `category`에 둘 다 받는다).
 * 주소 값: ?sort= — 고른 정렬(기본은 적지 않음. 대분류 전체는 탭을 옮길 때 잇기만 한다),
 * ?n= — 불러온 개수(12개 넘게 불러왔을 때만. 상세에서 뒤로 오면 되살린다),
 * ?seller= · ?brand= · ?nutrient= · ?ingredient= — 고른 판매처(API 코드) · 브랜드(브랜드 줄 이름) · 영양성분(API 코드) ·
 * 원재료(API 코드). 여럿이면 여러 번
 * (화면이 라우터 주소에서 읽는다),
 * ?state=error — 미리 보기. 목표는 기기 목표(쿠키), 고른 적이 없으면 다이어트(ONB_008)
 */
export default async function RankingCodePage({
  params,
  searchParams,
}: PageProps<"/ranking/[code]">) {
  const { code } = await params;
  const { sort, state } = await searchParams;
  const goal = (await readServerDeviceGoal()) ?? "WEIGHT_LOSS";
  const { majors } = await getRankingCategories();

  const major = findMajor(majors, code);
  if (major)
    return (
      <RankingMajorAll
        majors={majors}
        major={major}
        goal={goal}
        sort={parseRankingSort(sort)}
        failed={state === "error"}
      />
    );

  // 순위가 열리지 않았거나 없는 칩(API는 404 `RANKING_NOT_OPEN` · `RESOURCE_NOT_FOUND`)
  const chipMajor = majorOf(majors, code);
  if (!chipMajor) notFound();
  return (
    <RankingList
      majors={majors}
      major={chipMajor}
      // 다른 중분류로 옮기면 화면 상태(열린 시트 · 불러온 개수)를 새로 시작한다. 정렬 · 필터 · 개수는 화면이 주소에서 읽는다
      key={code}
      code={code}
      goal={goal}
      failed={state === "error"}
    />
  );
}
