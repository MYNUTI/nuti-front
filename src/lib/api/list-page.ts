/**
 * 검색 · 랭킹 목록의 페이지 번호와 이어 받기 값. 추천순 · 인기순은 새벽 계산 판(`snapshotId`)과 정렬 규칙 판(`sortVersion`)으로
 * 순서를 정해, 다음 페이지(page ≥ 1)는 첫 페이지 응답의 두 값을 `snapshot` · `sortVersion`으로 다시 보내야 내려 보는 사이
 * 계산이 바뀌어도 겹치거나 빠지는 제품이 없다(백엔드 `ListSort.SNAPSHOT_DOC` · `SORT_VERSION_DOC`, `2bcd4f4`).
 * 첫 페이지는 보내지 않는다(정렬 · 필터 · 종류 · 목표 · 로그인이 바뀌면 키가 바뀌어 첫 페이지부터 다시 받는다)
 */
export type ListPageParam = {
  page: number;
  snapshot?: number;
  sortVersion?: number;
};

export const FIRST_LIST_PAGE: ListPageParam = { page: 0 };

/** 첫 페이지 응답의 판 값을 이어 다음 페이지를 부를 값 */
export function nextListPage(
  first: { snapshotId: number | null; sortVersion: number },
  page: number,
): ListPageParam {
  return {
    page,
    snapshot: first.snapshotId ?? undefined,
    sortVersion: first.sortVersion,
  };
}
