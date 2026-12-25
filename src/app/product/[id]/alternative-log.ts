import { BAND_GRADE } from "@/app/history/history-row";
import type { ScoreBand } from "@/components/common/score-ring";
import { logEvent } from "@/lib/logging/track";
import type { GradeLetter } from "@/lib/product/types";

/** 3-2 · 3-4에서 더 맞는 제품을 눌렀을 때의 이벤트 `alternative_tap`(LOG_002) */
export function logAlternativeTap(
  screen: "3-2" | "3-4",
  fromGrade: GradeLetter | null,
  toBand: ScoreBand | null,
) {
  logEvent("alternative_tap", {
    screen,
    props: { from_grade: fromGrade, to_grade: toBand && BAND_GRADE[toBand] },
  });
}
