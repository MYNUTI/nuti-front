"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Dialog, Tabs } from "radix-ui";
import { useEffect, useRef, useState } from "react";

import { BottomCta } from "@/components/common/bottom-cta";
import { Button } from "@/components/common/button";
import { Chip } from "@/components/common/chip";
import { IconClose } from "@/components/icons";
import { LoadingText } from "@/components/common/loading-line";
import { Toast } from "@/components/common/toast";
import { rankingQueries } from "@/lib/ranking/queries";

import {
  type IngredientChip,
  NO_FILTERS,
  NUTRIENT_CHIPS,
  type NutrientFilter,
  type RankingFilters,
  type Seller,
} from "./model";
import {
  FILTER_TAB_LABEL,
  type FilterTab,
  ingredientLabel,
  ingredientReleasedMessage,
  nutrientLabel,
  SELLER_OPTIONS,
  sellerLabel,
  toggleIngredient,
} from "./format";
import { BrandMore } from "./ranking-brand-more";
import { CheckLine } from "./ranking-frame";

const TABS = (Object.keys(FILTER_TAB_LABEL) as FilterTab[]).map((value) => ({
  value,
  label: FILTER_TAB_LABEL[value],
}));

// 원재료 알림은 버튼 띠(고른 조건 칩 줄이 늘 있다: 위 12 + 칩 36 + 12 + 버튼 52 + 아래 여백) 위 12에 띄운다
const TOAST_ABOVE_CTA =
  "bottom-[calc(112px+max(var(--safe-bottom),12px)+12px)]";

/*
 * 2-5 · 2-5b 필터(【최종】 ⑥ 2-5b 9306:17693 · 18378 · 9311:32240, 2-5 브랜드 17879 · 18414) — 화면을 덮는 전체 시트.
 * 위 「필터」 + ✕, 탭 4칸(원재료는 그 범위에 뜨는 원재료 칩이 있을 때만), 탭 내용, 아래 고른 조건 칩 + 「초기화」 · 「n개 제품 보기」.
 * 고르는 동안은 시트 안에서만 바뀌고 「n개 제품 보기」를 눌러야 순위에 걸린다. ✕ · 뒤로는 고른 것을 버리고 닫는다.
 * 「초기화」는 시트 안의 고른 것을 모두(탭 셋) 지우고(메모에 없어 임시로 정함, 남은 질문 34), 조건 칩 ✕는 그 값만 뺀다.
 * 결과가 0개여도 버튼은 누를 수 있다(【최종】 메모).
 * 수는 고른 조건으로 서버가 센다(`GET /rankings/filters`, 고를 때마다 다시 부르고 새 수가 올 때까지 앞 수를 둔다).
 * 첫 화면(종류를 고르지 않았을 때)은 전체 제품을 기준으로 같은 시트를 보인다(브랜드 8칸 · 더 보기 · 숨김 규칙 · 개수,
 * SRCH_008 11-20). 백엔드가 종류 없이도 센다(PR #100 — UI 남은 질문 38 풀림).
 * 수를 아직 못 받았을 때(불러오는 중 · 실패)도 같은 모양이다.
 */
export function RankingFilterSheet({
  open,
  onOpenChange,
  tab: initialTab,
  category,
  categoryName,
  applied,
  onApply,
  ingredientTab,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** 연 칩의 탭 */
  tab: FilterTab;
  /** 지금 순위의 칩 · 대분류 코드. 첫 화면(종류를 고르지 않았을 때)은 null */
  category: string | null;
  /** 지금 순위의 종류 이름(2-5e 「○○ 브랜드, 가나다순」) */
  categoryName: string;
  /** 지금 순위에 걸린 필터. 열 때마다 여기서 시작한다 */
  applied: RankingFilters;
  onApply: (filters: RankingFilters) => void;
  /** 2-2 「원재료」 칩이 보이는지(`useRankingFilters`의 `ingredientTab`). 시트 응답이 오면 그 값을 따른다 */
  ingredientTab: boolean;
}) {
  const [tab, setTab] = useState(initialTab);
  const [draft, setDraft] = useState(applied);
  // BottomSheet와 같은 이유(Trigger 없이 open으로만 연다)로 연 순간의 포커스 요소를 기억했다가 돌려준다
  const returnFocus = useRef<HTMLElement | null>(null);
  // 2-5e 브랜드 더 보기는 시트 안에서 넘어가는 화면이다
  const [brandMore, setBrandMore] = useState(false);
  const moreButton = useRef<HTMLButtonElement>(null);
  const backFromMore = useRef(false);
  // 2-5e에서 돌아오면 「브랜드 더 보기」로 포커스를 돌려준다
  useEffect(() => {
    if (brandMore || !backFromMore.current) return;
    backFromMore.current = false;
    moreButton.current?.focus();
  }, [brandMore]);

  const sheetQuery = useQuery({
    ...rankingQueries.filters(category, draft),
    placeholderData: keepPreviousData,
  });
  const sheet = sheetQuery.data ?? null;
  // 2-5e 목록: 그 종류의 전체 브랜드와 수(다른 필터와 상관없다). 브랜드 더 보기를 열 때 부른다
  const brandQuery = useQuery({
    ...rankingQueries.brands(category),
    enabled: brandMore,
  });
  const brandList = brandQuery.data?.items ?? null;

  const toggleSeller = (seller: Seller) =>
    setDraft((d) => ({
      ...d,
      sellers: d.sellers.includes(seller)
        ? d.sellers.filter((s) => s !== seller)
        : SELLER_OPTIONS.map((o) => o.value).filter(
            (s) => s === seller || d.sellers.includes(s),
          ),
    }));
  // 위 8개 밖 브랜드 줄은 시트를 연 동안 한 번 체크했으면 풀거나 초기화해도 남긴다
  // (줄이 사라지면 다시 고를 수 없고 그 체크박스에 있던 포커스도 잃는다)
  const [keptBrands, setKeptBrands] = useState(applied.brands);
  const toggleBrand = (brand: string) => {
    setKeptBrands((k) => (k.includes(brand) ? k : [...k, brand]));
    setDraft((d) => ({
      ...d,
      brands: d.brands.includes(brand)
        ? d.brands.filter((b) => b !== brand)
        : [...d.brands, brand],
    }));
  };

  // 2-5 메모: 2-5e에서 고르고 돌아오면 고른 브랜드가 체크된 채 — 위 8개에 없는 고른 브랜드는 그 뒤에 잇는다
  const topBrands = sheet?.brands.top ?? [];
  const brandRows = [
    ...topBrands,
    // 위 8개 밖 브랜드의 수는 시트 응답에 없어 2-5e 목록(그 종류 전체 수)에서 읽고, 아직 없으면 수 없이 둔다
    ...keptBrands
      .filter((name) => !topBrands.some((b) => b.name === name))
      .map((name) => ({
        name,
        count: brandList?.find((b) => b.name === name)?.count,
      })),
  ];

  const toggleNutrient = (nutrient: NutrientFilter) =>
    setDraft((d) => ({
      ...d,
      nutrients: d.nutrients.includes(nutrient)
        ? d.nutrients.filter((n) => n !== nutrient)
        : NUTRIENT_CHIPS.map((c) => c.code).filter(
            (n) => n === nutrient || d.nutrients.includes(n),
          ),
    }));

  // 기준 상자는 마지막에 누른 칩 하나만, 그 칩 줄 바로 아래(【최종】 10030:18331). 풀었으면 숨긴다
  const [lastIngredient, setLastIngredient] = useState<IngredientChip | null>(
    null,
  );
  const [released, setReleased] = useState<{
    key: number;
    message: string;
  } | null>(null);
  const pressIngredient = (chip: IngredientChip) => {
    const result = toggleIngredient(draft.ingredients, chip);
    setDraft((d) => ({ ...d, ingredients: result.next }));
    setLastIngredient(chip);
    if (result.released.length > 0)
      setReleased((r) => ({
        key: (r?.key ?? 0) + 1,
        message: ingredientReleasedMessage(chip, result.released),
      }));
  };
  // 원재료 칸은 종류로만 정해져 고르는 동안 바뀌지 않는다(백엔드 `RankingService.ingredientChips`)
  const sections = sheet?.ingredients ?? null;
  const showIngredientTab = sections ? sections.length > 0 : ingredientTab;
  const tabs = TABS.filter(
    (t) =>
      t.value !== "ingredient" ||
      showIngredientTab ||
      applied.ingredients.length > 0,
  );

  const chips = [
    ...draft.sellers.map((seller) => ({
      key: `seller-${seller}`,
      label: sellerLabel(seller),
      remove: () => toggleSeller(seller),
    })),
    ...draft.brands.map((brand) => ({
      key: `brand-${brand}`,
      label: brand,
      remove: () => toggleBrand(brand),
    })),
    ...draft.nutrients.map((nutrient) => ({
      key: `nutrient-${nutrient}`,
      label: nutrientLabel(nutrient),
      remove: () => toggleNutrient(nutrient),
    })),
    ...draft.ingredients.map((ingredient) => ({
      key: `ingredient-${ingredient}`,
      label: ingredientLabel(ingredient),
      remove: () =>
        setDraft((d) => ({
          ...d,
          ingredients: d.ingredients.filter((c) => c !== ingredient),
        })),
    })),
  ];

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed-app inset-y-0 z-50 flex flex-col bg-bg-page pt-safe outline-none"
          onEscapeKeyDown={(event) => {
            // 2-5e에서 Esc는 ‹처럼 브랜드 탭으로 돌아간다(시트 전체를 닫으면 고른 것이 모두 버려진다)
            if (!brandMore) return;
            event.preventDefault();
            backFromMore.current = true;
            setBrandMore(false);
          }}
          onOpenAutoFocus={() => {
            returnFocus.current =
              document.activeElement instanceof HTMLElement
                ? document.activeElement
                : null;
          }}
          onCloseAutoFocus={(event) => {
            if (!returnFocus.current?.isConnected) return;
            event.preventDefault();
            returnFocus.current.focus();
          }}
        >
          {brandMore ? (
            <BrandMore
              categoryName={categoryName}
              brands={
                brandList && [
                  ...brandList,
                  // 그 종류에 없는 브랜드가 주소로 들어와 골라져 있어도 보이고 풀 수 있게 0개 줄로 둔다
                  ...draft.brands
                    .filter((name) => !brandList.some((b) => b.name === name))
                    .map((name) => ({ name, count: 0 })),
                ]
              }
              failed={brandQuery.isError}
              onRetry={() => void brandQuery.refetch()}
              selected={draft.brands}
              onToggle={toggleBrand}
              onBack={() => {
                backFromMore.current = true;
                setBrandMore(false);
              }}
            />
          ) : (
            <>
              <div className="relative flex h-13 shrink-0 items-center justify-center">
                <Dialog.Title className="text-body1-bold text-text-strong">
                  필터
                </Dialog.Title>
                <Dialog.Close
                  aria-label="닫기"
                  className="absolute right-1 flex size-12 items-center justify-center text-icon-default"
                >
                  <IconClose />
                </Dialog.Close>
              </div>

              <Tabs.Root
                value={tab}
                onValueChange={(value) => setTab(value as FilterTab)}
                className="flex min-h-0 flex-1 flex-col"
              >
                <Tabs.List
                  aria-label="필터 종류"
                  className="flex shrink-0 border-b border-line-default"
                >
                  {tabs.map((t) => (
                    <Tabs.Trigger
                      key={t.value}
                      value={t.value}
                      className="flex h-12 flex-1 items-center justify-center text-body1-medium text-text-sub data-[state=active]:-mb-px data-[state=active]:border-b-2 data-[state=active]:border-text-strong data-[state=active]:text-body1-bold data-[state=active]:text-text-strong"
                    >
                      {t.label}
                    </Tabs.Trigger>
                  ))}
                </Tabs.List>

                <Tabs.Content
                  value="seller"
                  className="min-h-0 flex-1 overflow-y-auto outline-none"
                >
                  <ul className="pt-3 pb-1">
                    {SELLER_OPTIONS.map(({ value, label }) => (
                      <CheckLine
                        key={value}
                        label={label}
                        count={
                          sheet?.sellers.find((seller) => seller.code === value)
                            ?.count
                        }
                        checked={draft.sellers.includes(value)}
                        onChange={() => toggleSeller(value)}
                      />
                    ))}
                  </ul>
                </Tabs.Content>

                <Tabs.Content
                  value="brand"
                  className="min-h-0 flex-1 overflow-y-auto outline-none"
                >
                  {!sheet && (
                    // 실패 문장 · 다시 시도는 그림이 없다(API 플랜 「남은 질문」)
                    <div className="flex items-center gap-1 px-5 pt-4">
                      <p role="status" className="text-body2 text-text-sub">
                        {sheetQuery.isError ? (
                          "브랜드를 불러오지 못했어요"
                        ) : (
                          <LoadingText />
                        )}
                      </p>
                      {sheetQuery.isError && (
                        <Button
                          kind="text"
                          size="S"
                          onClick={() => void sheetQuery.refetch()}
                        >
                          다시 시도
                        </Button>
                      )}
                    </div>
                  )}
                  <ul className="pt-3 pb-1">
                    {brandRows.map(({ name, count }) => (
                      <CheckLine
                        key={name}
                        label={name}
                        count={count}
                        checked={draft.brands.includes(name)}
                        onChange={() => toggleBrand(name)}
                      />
                    ))}
                  </ul>
                  {/* 「전체 n개」 · 버튼은 2-5e가 보일 목록(그 종류 전체)으로 센다. 판매처로 거른 수로 세면
                      판매처를 고른 뒤 버튼이 사라져 2-5e에 못 들어간다(남은 질문 35) */}
                  {sheet && sheet.brands.totalBrands > topBrands.length && (
                    <button
                      ref={moreButton}
                      type="button"
                      onClick={() => setBrandMore(true)}
                      className="w-full px-5 py-3 text-left text-body2-medium text-brand-link"
                    >
                      브랜드 더 보기 (전체{" "}
                      {sheet.brands.totalBrands.toLocaleString("ko-KR")}개){" "}
                      <span aria-hidden>›</span>
                    </button>
                  )}
                </Tabs.Content>

                <Tabs.Content
                  value="nutrient"
                  className="min-h-0 flex-1 overflow-y-auto outline-none"
                >
                  <div className="flex flex-col gap-3 px-5 pt-4 pb-2">
                    {/* 그 종류에서 해당 제품이 너무 적거나 많은 칩은 서버가 숨긴다(hidden) */}
                    <div className="flex flex-wrap gap-2">
                      {(sheet?.nutrients ?? NUTRIENT_CHIPS)
                        // 수를 모르면(첫 화면 · 불러오는 중) 숨길지 몰라 칩을 다 보인다.
                        // 열 때 이미 걸려 있던 칩(다른 종류에서 이어 옴 · 주소로 들어옴)은 이 종류에서 숨김이어도
                        // 보이고 풀 수 있게 둔다. 시트를 연 동안은 풀어도 남아 포커스를 잃지 않는다
                        .filter(
                          (chip) =>
                            !("hidden" in chip && chip.hidden) ||
                            applied.nutrients.includes(chip.code),
                        )
                        .map((chip) => (
                          <Chip
                            key={chip.code}
                            selected={draft.nutrients.includes(chip.code)}
                            onClick={() => toggleNutrient(chip.code)}
                          >
                            {chip.label}
                          </Chip>
                        ))}
                    </div>
                    {/* 고른 칩의 기준 숫자. 여럿이면 칩 순서대로 한 줄씩(그림은 하나만, 남은 질문 36) */}
                    {draft.nutrients.length > 0 && (
                      <div className="rounded-md bg-bg-field px-3.5 py-3 text-body2 text-text-body">
                        {draft.nutrients.map((code) => {
                          const chip = (
                            sheet?.nutrients ?? NUTRIENT_CHIPS
                          ).find((c) => c.code === code)!;
                          return (
                            <p key={code}>
                              {chip.label}: {chip.rule}
                            </p>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </Tabs.Content>

                <Tabs.Content
                  value="ingredient"
                  className="min-h-0 flex-1 overflow-y-auto outline-none"
                >
                  {!sections ? (
                    // 불러오는 중 · 실패 그림은 없어 브랜드 탭과 같게 둔다. 배포 전 서버(필드 없음)도 실패로 본다
                    <div className="flex items-center gap-1 px-5 pt-4">
                      <p role="status" className="text-body2 text-text-sub">
                        {sheetQuery.isError || sheet ? (
                          "원재료를 불러오지 못했어요"
                        ) : (
                          <LoadingText />
                        )}
                      </p>
                      {(sheetQuery.isError || sheet) && (
                        <Button
                          kind="text"
                          size="S"
                          onClick={() => void sheetQuery.refetch()}
                        >
                          다시 시도
                        </Button>
                      )}
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-col gap-4.5 px-5 pt-4">
                        {sections.map((section) => (
                          <section
                            key={section.code}
                            aria-labelledby={`ingredient-${section.code}`}
                            className="flex flex-col"
                          >
                            <h3
                              id={`ingredient-${section.code}`}
                              className="text-[15px] leading-[22px] font-bold text-text-strong"
                            >
                              {section.label}
                            </h3>
                            {section.rows.map((row, index) => {
                              const ruled = row.chips.find(
                                (c) =>
                                  c.code === lastIngredient &&
                                  draft.ingredients.includes(c.code),
                              );
                              return (
                                <div
                                  key={row.row}
                                  // 감미료 칸만 줄이 둘이라 줄 이름을 보인다(「미포함」 위 10 · 「포함」 위 12)
                                  className={`flex flex-col gap-2 ${index > 0 ? "pt-3" : "pt-2.5"}`}
                                >
                                  {section.rows.length > 1 && (
                                    <p className="text-[13px] leading-[18px] font-semibold text-text-sub">
                                      {row.label}
                                    </p>
                                  )}
                                  <div className="flex flex-wrap gap-2">
                                    {row.chips.map((chip) => (
                                      <Chip
                                        key={chip.code}
                                        selected={draft.ingredients.includes(
                                          chip.code,
                                        )}
                                        onClick={() =>
                                          pressIngredient(chip.code)
                                        }
                                      >
                                        {chip.label}
                                      </Chip>
                                    ))}
                                  </div>
                                  {ruled && (
                                    // 서버 글은 「알룰로스: … / 다른 감미료가 …」처럼 「 / 」로 줄을 나눈다
                                    <div className="rounded-md bg-bg-field px-3.5 py-3 text-body2 text-text-body">
                                      {ruled.rule.split(" / ").map((line) => (
                                        <p key={line}>{line}</p>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </section>
                        ))}
                      </div>
                      <p className="px-5 py-3 text-body2 text-text-sub">
                        알레르기는 포장 표시를 꼭 확인하세요
                      </p>
                    </>
                  )}
                </Tabs.Content>
              </Tabs.Root>
              {released && (
                <Toast
                  key={released.key}
                  message={released.message}
                  className={TOAST_ABOVE_CTA}
                />
              )}

              <BottomCta
                className="border-t border-line-default"
                // 여러 개 고를 때의 뜻 · 「식약처 표시 기준과 같아요」 줄은 두지 않는다(SRCH_008 12-11)
                chips={
                  chips.length > 0 &&
                  chips.map(({ key, label, remove }) => (
                    <Chip key={key} kind="removable" selected onClick={remove}>
                      {label}
                    </Chip>
                  ))
                }
              >
                <Button
                  kind="tertiary"
                  className="px-5"
                  onClick={() => setDraft(NO_FILTERS)}
                >
                  초기화
                </Button>
                <Button
                  kind="primary"
                  className="flex-1"
                  onClick={() => {
                    onApply(draft);
                    onOpenChange(false);
                  }}
                >
                  {sheet
                    ? `${sheet.count.toLocaleString("ko-KR")}개 제품 보기`
                    : "적용하기"}
                </Button>
              </BottomCta>
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
