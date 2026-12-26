import type { KcalBand } from "./body-kcal";

/*
 * 5-7b 구간별 문장(【최종】 그림은 2,500kcal 한 장, 2,000 · 1,500은 메모 「같은 틀에 글자만 다름」).
 * 메모의 2,000kcal 「제목 · 본문」은 「바뀌는 것」 자리의 제목 · 본문으로 읽었다(UI 플랜 남은 질문 86)
 */

export type ResultSection = { heading: string; body: string };

const KEEP: ResultSection = {
  heading: "그대로인 것",
  body: "근육 증가 점수는 그대로예요.\n다이어트 점수도 칼로리 말고는 매기는 방식이 같아요.",
};

const MY_DAILY =
  "영양성분 %는 내 하루 기준으로 보여 드리고,\n아쉬운 점도 내 하루 기준으로 먼저 골라요.";

const kcal = (value: number) => `${value.toLocaleString("ko-KR")}kcal`;

/**
 * `savedBand`는 지금 점수에 쓰는 구간(맞추기 전이면 기본 2,000). 다른 구간에서 2,000으로 고치면 점수가 바뀌므로
 * 「점수는 그대로예요」 대신 다른 구간과 같은 틀을 쓴다
 */
export function resultCopy(
  band: KcalBand,
  savedBand: KcalBand,
): {
  sections: ResultSection[];
  button: string;
} {
  if (band === 2000 && savedBand === 2000)
    return {
      sections: [
        {
          heading: "점수는 그대로예요",
          body: "가장 가까운 기준이 표준과 같은 2,000kcal라 다이어트 점수는 지금과 같아요. 영양성분 %와 아쉬운 점은 내 하루 기준으로 보여 드려요.",
        },
      ],
      button: "확인했어요",
    };
  if (band === 1500)
    return {
      sections: [
        {
          heading: "바뀌는 것",
          body: `다이어트 점수를 가장 가까운\n1,500kcal 기준으로 다시 계산해요.\n하루 칼로리 기준은 1,500, 2,000, 2,500, 3,000kcal 네 단계예요.\n칼로리가 높은 제품의 점수가 낮아질 수 있어요.\n${MY_DAILY}`,
        },
        KEEP,
      ],
      button: `${kcal(band)} 기준으로 보기`,
    };
  return {
    sections: [
      {
        heading: "바뀌는 것",
        body: `다이어트 점수를 가장 가까운\n${kcal(band)} 기준으로 다시 계산해요.\n하루 칼로리 기준은 1,500, 2,000, 2,500, 3,000kcal 네 단계예요.\n${MY_DAILY}`,
      },
      KEEP,
    ],
    button: `${kcal(band)} 기준으로 보기`,
  };
}
