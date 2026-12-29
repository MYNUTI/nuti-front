import { ProductCardPhoto } from "@/components/common/product-card-photo";
import { ScoreRing, type ScoreBand } from "@/components/common/score-ring";
import { SortedTags } from "@/components/common/sorted-tags";
import { cn } from "@/lib/utils";
import { ProductLink } from "@/components/common/product-link";

export type ProductCardItem = {
  id: string;
  brand: string;
  name: string;
  /** 없으면 「사진 없음」 그림(2-4 사진이 없는 제품이 섞일 때) */
  image: string | null;
  /** 사진 원본 크기(정사각) */
  imageSize: number;
  score: number;
  band: ScoreBand;
  /** warn이면 분홍(걸리는 성분) */
  tags: { label: string; warn?: boolean }[];
};

/** 카드가 받는 값. 점수가 없는 제품(분석 전)은 점수 · 구간이 null — 점수 링 대신 회색 「점수 없음」 알약, 태그 없음(2-4) */
export type ProductCardInput = Omit<ProductCardItem, "score" | "band"> & {
  score: number | null;
  band: ScoreBand | null;
  /** 점수를 매기지 않는 종류(술 · 영유아식 등). 점수 링 · 「점수 없음」 없이 태그 자리에 「점수를 매기지 않아요」(【최종】 2-4) */
  excluded?: boolean;
  /** 영양소 정렬 값(「100g당 단백질 21g」). 있으면 태그 칸이 두 줄(`SortedTags`) */
  sortText?: string | null;
  /**
   * 판매가 끝난 제품(단종 · 생산 중단). 사진 오른쪽 위에 회색 알약 「단종」(【최종】 10155:22494 메모). 「생산 중단 · 재고
   * 판매 중」은 메모에 없어 붙이지 않는다(UI 남은 질문 93)
   */
  ended?: boolean;
};

/** 이름이 브랜드와 같은 말로 시작하면 이름에서 뺀다(【최종】 2-4 메모 — 4-3 줄 이름도 같은 규칙) */
export function nameWithoutBrand(name: string, brand: string | null) {
  return brand && name.startsWith(`${brand} `)
    ? name.slice(brand.length).trim() || name
    : name;
}

/*
 * 제품 사진 카드. 2-1 홈 「편의점 인기 상품」, 3-2 「더 맞는 제품」은 가로로 미는 줄(폭 114),
 * 3-4 더 맞는 제품(전체)는 3열 격자(fluid — 칸 폭을 채운다)로 같은 카드를 쓴다.
 * 사진 · 브랜드 + 점수 링 · 이름 두 줄 · 태그 두 줄. 이름 · 태그 칸은 높이를 고정해 카드 높이가 같다.
 * 【최종】 2-4 메모: 이름이 브랜드와 같은 말로 시작하면 이름에서 뺀다. 긴 브랜드는 말줄임.
 */
export function ProductCard({
  product,
  fluid = false,
  href = `/product/${product.id}`,
  onClick,
}: {
  product: ProductCardInput;
  /** 격자 칸 폭을 채운다. 기본은 가로로 미는 줄의 폭 114 */
  fluid?: boolean;
  /** 기본은 3-2 제품 결과 */
  href?: string;
  onClick?: () => void;
}) {
  const name = nameWithoutBrand(product.name, product.brand);
  return (
    <ProductLink
      href={href}
      onClick={onClick}
      className={cn(
        "flex shrink-0 flex-col gap-1.5",
        fluid ? "min-w-0" : "w-[114px]",
      )}
    >
      <span className="relative block">
        <ProductCardPhoto
          key={product.image}
          src={product.image}
          size={product.imageSize}
          fluid={fluid}
        />
        {product.ended && (
          // 화면 읽기는 이름 뒤에서 읽는다(아래 sr-only)
          <span
            aria-hidden
            className="absolute top-1.5 right-1.5 flex h-5 items-center rounded-full bg-text-sub px-1.5 text-[11px] font-semibold text-white"
          >
            단종
          </span>
        )}
      </span>
      <span className="flex h-8 items-center gap-1.5">
        <span className="min-w-0 flex-1 truncate text-[12px] leading-4 text-text-sub">
          {product.brand}
        </span>
        {product.excluded ? null : product.score !== null &&
          product.band !== null ? (
          // 디자인은 S(32) 링을 30으로 줄여 놓았다. 부품 크기 S를 그대로 쓴다
          <ScoreRing score={product.score} band={product.band} size="S" />
        ) : (
          <span className="shrink-0 rounded-[4px] bg-bg-band px-1.5 py-0.5 text-[11px] leading-4 font-bold text-text-sub">
            점수 없음
          </span>
        )}
      </span>
      <span className="line-clamp-2 h-9 text-[13px] leading-[18px] font-medium wrap-anywhere break-keep text-text-strong">
        {name}
        {product.ended && <span className="sr-only"> · 단종</span>}
      </span>
      {product.sortText ? (
        <SortedTags
          sortText={product.sortText}
          tags={product.tags}
          excluded={product.excluded}
          size={11}
        />
      ) : (
        <span className="flex h-11 flex-wrap content-start gap-1 overflow-hidden">
          {product.excluded && (
            <span className="rounded-[4px] bg-bg-band px-1.5 py-0.5 text-[11px] leading-4 font-bold text-text-sub">
              점수를 매기지 않아요
            </span>
          )}
          {product.tags.map((t) => (
            <span
              key={t.label}
              className={cn(
                "rounded-[4px] px-1.5 py-0.5 text-[11px] leading-4",
                t.warn
                  ? "bg-accent-pink-weak text-accent-pink-text"
                  : "bg-bg-band text-text-body",
              )}
            >
              {t.label}
            </span>
          ))}
        </span>
      )}
    </ProductLink>
  );
}
