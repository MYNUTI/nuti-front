import { cn } from "@/lib/utils";

type Tag = { label: string; warn?: boolean };

/*
 * 영양소 정렬일 때 카드 태그 칸 두 줄(【최종】 2-2 점수 순위(단백질 많은 순) 9306:19259 · 2-4 검색 결과(단백질 많은 순 ·
 * 점수를 매기지 않는 카테고리가 섞였을 때) 10158:22628, SRCH_001 · SRCH_007 12-18 · 12-19).
 * 첫 줄은 정렬 값(「100g당 단백질 21g」), 둘째 줄은 원래 태그를 한 줄에 들어가는 만큼 — 줄일 때는 회색 좋은 점부터 빼고
 * 분홍 아쉬운 점은 남긴다. 좋은 점만 묶은 칸이 줄어들며 넘친 태그를 안 보이는 다음 줄로 넘긴다(글자 폭을 재지 않고).
 * 점수를 매기지 않는 카테고리는 둘째 줄이 회색 굵은 「점수를 매기지 않아요」다
 */
export function SortedTags({
  sortText,
  tags,
  excluded = false,
  size,
}: {
  sortText: string;
  tags: Tag[];
  excluded?: boolean;
  /** 2-4 검색 · 홈 · 3-2 카드는 11, 2-2 랭킹 카드는 12 */
  size: 11 | 12;
}) {
  const font = size === 12 ? "text-[12px]" : "text-[11px]";
  const base = cn(
    "shrink-0 rounded-[4px] px-1.5 py-0.5 leading-4 whitespace-nowrap",
    font,
  );
  const good = tags.filter((tag) => !tag.warn);
  const warn = tags.filter((tag) => tag.warn);
  return (
    <span className="flex h-11 flex-col gap-1 overflow-hidden">
      <span className="flex h-5 min-w-0">
        {/* 넘치면 숫자 중간에서 잘리지 않게 말줄임(줄어들 수 있어야 해서 `base`의 shrink-0을 쓰지 않는다) */}
        <span
          className={cn(
            "min-w-0 truncate rounded-[4px] bg-bg-band px-1.5 py-0.5 leading-4 text-text-body",
            font,
          )}
        >
          {sortText}
        </span>
      </span>
      {excluded ? (
        <span className="flex h-5">
          <span className={cn(base, "bg-bg-band font-bold text-text-sub")}>
            점수를 매기지 않아요
          </span>
        </span>
      ) : (
        <span className="flex h-5 min-w-0 gap-1 overflow-hidden">
          {good.length > 0 && (
            <span className="flex h-5 min-w-0 flex-wrap gap-1 overflow-hidden">
              {good.map((tag) => (
                <span
                  key={tag.label}
                  className={cn(base, "bg-bg-band text-text-body")}
                >
                  {tag.label}
                </span>
              ))}
            </span>
          )}
          {warn.map((tag) => (
            <span
              key={tag.label}
              className={cn(base, "bg-accent-pink-weak text-accent-pink-text")}
            >
              {tag.label}
            </span>
          ))}
        </span>
      )}
    </span>
  );
}
