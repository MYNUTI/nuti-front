import type { Goal } from "@/lib/goal/types";
import type { HistoryGrade } from "@/lib/history/types";

export const historyKeys = {
  all: ["history"] as const,
  lists: () => [...historyKeys.all, "list"] as const,
  /** 카드의 점수 · 태그 · 더 맞는 제품이 목표 기준이라 목표마다, 거른 등급마다 따로 캐시한다(등급은 순서 · 중복을 맞춘다) */
  list: (goal: Goal, grades: readonly HistoryGrade[]) =>
    [...historyKeys.lists(), goal, [...new Set(grades)].sort()] as const,
};
