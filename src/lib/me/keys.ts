export const meKeys = {
  all: ["me"] as const,
  summary: () => [...meKeys.all, "summary"] as const,
  user: () => [...meKeys.all, "user"] as const,
  settings: () => [...meKeys.all, "settings"] as const,
  /** 4-3 내가 보낸 분석 요청 · 오류 제보 */
  contributions: () => [...meKeys.all, "contributions"] as const,
};

// 약관은 사용자와 무관해 `meKeys.all` 무효화에 걸리지 않게 따로 둔다
export const metaKeys = {
  policies: () => ["meta", "policies"] as const,
};
