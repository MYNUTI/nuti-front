export const bodyKeys = {
  all: ["body"] as const,
  /** 저장한 몸 정보. 로그인한 계정마다 다르다 */
  mine: () => [...bodyKeys.all, "mine"] as const,
};
