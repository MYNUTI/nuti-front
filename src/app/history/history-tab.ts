export type HistoryTab = "recent" | "saved" | "requests";

/** 주소의 `?tab=` → 기록 탭. 없거나 모르는 값이면 최근 본 제품(page · 뼈대가 같이 쓴다) */
export function toHistoryTab(value: unknown): HistoryTab {
  return value === "saved" || value === "requests" ? value : "recent";
}
