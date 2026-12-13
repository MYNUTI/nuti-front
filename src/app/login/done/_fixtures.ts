/*
 * 5-6b 연결 완료 미리보기(`?state=`) 데이터. 값은 【최종】 5-6b 프레임 그대로다. 실제 화면은 로그인 결과로 그린다(`to-done.ts`).
 */
export type MovedRecords = { recent: number; saved: number; requests: number };

export const FIXTURE_DONE = {
  nickname: "마이뉴티사용자",
  maskedEmail: "ab***@kakao.com",
  records: { recent: 12, saved: 3, requests: 3 } satisfies MovedRecords,
};
