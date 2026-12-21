import { ApiError, isRejectedByServer } from "@/lib/api/errors";

/** 기능명세 「저장(♡), 즐겨찾기」(11-22 대표 결정) — 3-2 · 4-1 · 4-4가 같이 쓴다 */
export const SAVE_REMOVED = "저장을 풀었어요";
export const SAVE_FAILED = "저장하지 못했어요. 다시 눌러 주세요.";
export const REMOVE_FAILED = "저장을 풀지 못했어요. 다시 눌러 주세요.";

/**
 * 저장 · 풀기 실패 때 화면이 띄울 문장. 서버가 거절했으면(4xx — 200개 한도 409 `SAVE_LIMIT_EXCEEDED` 등) 다시 눌러도
 * 같아 서버 문구를, 세션 만료(401 — 「다시 로그인해 주세요」가 맡는다) · 취소면 띄우지 않는다(null). 그 밖은 명세 문장
 */
export function saveFailure(error: unknown, fallback: string): string | null {
  if (error instanceof ApiError) {
    if (error.status === 401 || error.code === "CANCELED") return null;
    if (isRejectedByServer(error)) return error.message;
  }
  return fallback;
}
