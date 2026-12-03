import type { AxiosInstance } from "axios";
import { unwrap } from "@/lib/api/response";
import type { ApiSuccess } from "@/lib/api/types";
import type { Goal } from "@/lib/goal/types";
import { toHistoryPage } from "@/lib/history/mapper";
import type { HistoryGrade, HistoryPageDto } from "@/lib/history/types";

/**
 * 최근 본 제품. `page`는 0부터, `size`는 서버 상한을 넘으면 400 `INVALID_QUERY_PARAM`. `goal`을 빼면 서버가
 * WEIGHT_LOSS로 답해 늘 보낸다. `grades`는 여러 개면 그중 하나(`grade=A&grade=B`), 비면 보내지 않는다.
 * 토큰 · 익명 ID가 모두 없으면 400 `ANONYMOUS_ID_REQUIRED`(익명 ID는 기기가 늘 만들어 보낸다)
 */
export function fetchHistory(
  http: AxiosInstance,
  params: { goal: Goal; grades: HistoryGrade[]; page: number; size: number },
  signal?: AbortSignal,
) {
  const { grades, ...rest } = params;
  return http
    .get<ApiSuccess<HistoryPageDto>>("/me/history", {
      params: { ...rest, grade: grades.length > 0 ? grades : undefined },
      // 배열을 `grade=A&grade=B`로 보낸다(axios 기본 `grade[]=A`는 서버가 읽지 못한다)
      paramsSerializer: { indexes: null },
      signal,
    })
    .then(unwrap)
    .then(toHistoryPage);
}
