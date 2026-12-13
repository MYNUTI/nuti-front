/*
 * 「불러오는 중」 한 줄(그린 화면이 없는 목록 로딩, 2-4 「더 불러오는 중」과 같은 모양).
 * M — 기록 · 검색 · 비교 목록 · S — 랭킹 · 홈 구역의 작은 한 줄
 */
export function LoadingLine({ size = "M" }: { size?: "M" | "S" }) {
  if (size === "S")
    return (
      <p
        role="status"
        className="py-3 text-center text-[13px] leading-4 text-text-sub"
      >
        불러오는 중
      </p>
    );
  return (
    <div className="flex h-12 items-center justify-center pt-5">
      <p role="status" className="text-body2 text-text-sub">
        불러오는 중
      </p>
    </div>
  );
}
