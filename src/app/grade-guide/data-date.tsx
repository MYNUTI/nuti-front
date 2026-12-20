"use client";

import { useQuery } from "@tanstack/react-query";

import { toKstIso } from "@/lib/api/kst";
import { rankingQueries } from "@/lib/ranking/queries";

/**
 * 「2026. 12. 18.」. 서버는 적재 시각을 시간대 없이 한국 시각으로 보낸다(`RankingDtos` `LocalDateTime` · JVM Asia/Seoul,
 * 백엔드 `0b54020`). 그대로 `Date`로 읽으면 기기 시간대로 해석돼 해외 기기에서 날짜가 밀려, 시간대가 없으면 한국(`+09:00`)을
 * 붙여 읽는다(`toKstIso`, 4-1 기록과 같다)
 */
export function formatDataDate(value: string): string | null {
  const date = new Date(toKstIso(value));
  if (Number.isNaN(date.getTime())) return null;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const part = (type: string) => parts.find((p) => p.type === type)?.value;
  return `${part("year")}. ${part("month")}. ${part("day")}.`;
}

/**
 * 5-4 맨 아래 「성분 데이터 기준일」. 기능명세 RSLT_008 「데이터를 새로 적재하면 기준일을 적재한 날로 갱신」이라 랭킹 분류 응답의
 * 마지막 제품 적재 시각(`GET /rankings/categories`의 `updatedAt`, 읽기 전용 · 랭킹과 같은 캐시)을 쓴다. 받기 전 · 값이 없으면
 * 줄을 숨긴다
 */
export function DataDate() {
  const { data } = useQuery(rankingQueries.categories());
  const date = data?.updatedAt ? formatDataDate(data.updatedAt) : null;
  if (!date) return null;
  return <p>성분 데이터 기준일 {date}</p>;
}
