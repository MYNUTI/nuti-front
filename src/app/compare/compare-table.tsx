"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { SCREEN_GOAL } from "@/app/my/goals";
import { DEFAULT_RANKING_SORT, rankingHref } from "@/app/ranking/format";
import { Button } from "@/components/common/button";
import { EmptyState } from "@/components/common/empty-state";
import { LoadingState } from "@/components/common/loading-state";
import { SCORE_BAND_LABEL, ScoreRing } from "@/components/common/score-ring";
import { Skeleton } from "@/components/common/skeleton";
import { ConfirmSheet } from "@/components/common/sheet";
import { Thumb } from "@/components/common/thumb";
import { Toast } from "@/components/common/toast";
import { Toggle } from "@/components/common/toggle";
import { logCompareAdd } from "@/components/compare/compare-log";
import {
  COMPARE_MAX,
  clearCompare,
  readCompare,
  removeFromCompare,
  restoreToCompare,
  useCompare,
} from "@/components/compare/compare-store";
import { isRejectedByServer } from "@/lib/api/errors";
import { useDeviceGoal } from "@/lib/goal/device";
import type { Goal } from "@/lib/goal/types";
import { logEvent } from "@/lib/logging/track";
import { productQueries } from "@/lib/product/queries";
import { cn } from "@/lib/utils";
import { ProductLink } from "@/components/common/product-link";

import {
  bestIds,
  betterDirection,
  formatValue,
  roundValue,
  majorityCategory,
} from "./compare-rules";
import {
  toCompareColumns,
  type CompareProduct,
  type CompareRowKey,
} from "./to-compare";

/** 표 줄. scored = 점수에 쓰는 성분(굵게 고르는 줄). 탄수화물·지방은 점수에 쓰지 않아 굵게 하지 않는다(【최종】 메모) */
const ROWS: {
  key: CompareRowKey;
  label: string;
  unit: "kcal" | "g" | "mg";
  scored: boolean;
}[] = [
  { key: "calories", label: "칼로리", unit: "kcal", scored: true },
  { key: "protein", label: "단백질", unit: "g", scored: true },
  { key: "carbohydrate", label: "탄수화물", unit: "g", scored: false },
  { key: "sugar", label: "당류", unit: "g", scored: true },
  { key: "fat", label: "지방", unit: "g", scored: false },
  { key: "sodium", label: "나트륨", unit: "mg", scored: true },
];

const noSubscribe = () => () => undefined;

/*
 * 3-5 제품 비교 표(【최종】 ⑤). 열 = 비교함에 담은 제품(점수가 가장 높은 제품이 첫 열), 행 = 점수 · 영양성분(100g당).
 * 행 이름 열은 고정이고 제품 열은 폭 148(3개 이상이면 132), 넘치면 옆으로 민다. 끝 열은 늘 「+ 제품 추가」(열 전체를 누름).
 * 점수 줄은 화면 폭 회색 바탕 + 링 아래 구간 이름. 점수에 쓰는 줄에서 목표에 더 맞는 값만 굵게. 열 강조 색은 없다.
 */
export function CompareTable({
  serverGoal,
}: {
  /** 서버가 기기 쿠키로 읽은 내 목표. 브라우저에서는 기기 목표(`useDeviceGoal`)를 따른다 */
  serverGoal: Goal;
}) {
  const router = useRouter();
  const compare = useCompare();
  const goal = useDeviceGoal() ?? serverGoal;
  // 서버 렌더에서는 비교함을 못 읽는다. 브라우저 값을 읽은 뒤에만 빈 비교함을 판단한다
  const client = useSyncExternalStore(
    noSubscribe,
    () => true,
    () => false,
  );
  /*
   * `GET /products/compare`(2~4개, 조회수를 남기지 않는다). 열을 빼고 되돌려 조합이 바뀌면 다시 받는 동안 앞 결과에서
   * 남은 제품만 골라 바로 보인다. 1개만 남으면 서버가 받지 않아 부르지 않고 앞 결과의 그 하나를 보인다
   */
  const query = useQuery({
    ...productQueries.compare(
      compare.map((item) => item.id),
      goal,
    ),
    placeholderData: keepPreviousData,
  });
  // 없어진 제품은 서버가 빼고 알려 준다. 비교함에서 그 제품만 지운다(남은 조합으로 다시 받는다)
  // 담은 제품이 모두 없어졌으면 홈으로 보내지 않고 「담아 둔 제품을 비교할 수 없어요」(【최종】 10149:21534)
  // 비교함을 지우면 응답이 바뀌어 다시 셀 수 없어, 처음 알았을 때 남겨 둔다(렌더 중에 맞춘다)
  const [allGone, setAllGone] = useState(false);
  const missingIds = query.data?.missingIds;
  if (!allGone && missingIds?.length && query.data?.items.length === 0)
    setAllGone(true);
  useEffect(() => {
    missingIds?.forEach(removeFromCompare);
  }, [missingIds]);
  const products = toCompareColumns(
    query.data?.items ?? [],
    compare.map((item) => item.id),
    goal,
  );
  const [confirmOpen, setConfirmOpen] = useState(false);
  // 「1회 제공량으로 보기」. 끄면 100g당, 켜면 서버가 준 1회 제공량 값(점수는 그대로)
  const [perServing, setPerServing] = useState(false);
  const servingNoteId = useId();
  // 1회 제공량으로 볼 때는 열 머리에 「1회 제공량 60g」 줄이 늘어 머리를 그만큼 키운다(왼쪽 기준 칸 · 끝 열도 같이)
  const headerHeight = perServing ? "h-52" : "h-48";
  const [toast, setToast] = useState<{
    key: number;
    message: string;
    action?: { label: string; onClick: () => void };
  } | null>(null);
  const showToast = (t: {
    message: string;
    action?: { label: string; onClick: () => void };
  }) => setToast((prev) => ({ ...t, key: (prev?.key ?? 0) + 1 }));
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [scroll, setScroll] = useState({ start: 0, size: 1 });

  // 표 폭이 바뀌면(열을 빼거나 화면을 돌림) 스크롤 표시를 다시 잰다
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const measure = () =>
      setScroll({
        start: el.scrollLeft / el.scrollWidth,
        size: el.clientWidth / el.scrollWidth,
      });
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    for (const child of el.children) observer.observe(child);
    return () => observer.disconnect();
  }, [products.length]);

  useEffect(() => {
    const count = readCompare().length;
    // 비었으면 홈으로 보내 비교 화면을 본 것이 아니다
    if (count > 0)
      logEvent("compare_view", { screen: "3-5", props: { n_products: count } });
  }, []);

  const empty = client && compare.length === 0;
  // 비우기로 비었을 때는 들어온 화면으로 가는 중이라 홈으로 보내지 않는다
  const leaving = useRef(false);
  useEffect(() => {
    // 빈 비교함은 디자인에 없다. 담은 게 없으면 홈으로 보낸다(UI 플랜 「남은 질문」 20)
    if (empty && !leaving.current && !allGone) router.replace("/home");
  }, [empty, router, allGone]);

  // 「제외하기」를 누르면 그 버튼이 열과 함께 사라진다. 옆 열의 「제외하기」로 포커스를 옮긴다
  const removeRefs = useRef(new Map<string, HTMLButtonElement>());
  const focusRemove = (id: string) =>
    requestAnimationFrame(() => removeRefs.current.get(id)?.focus());
  const remove = (id: string) => {
    const index = products.findIndex((p) => p.id === id);
    const next = products[index + 1] ?? products[index - 1];
    // 되돌리기는 담은 자리 · 시각 그대로 넣는다
    const storeIndex = compare.findIndex((item) => item.id === id);
    const stored = compare[storeIndex];
    const removeAndLog = () => {
      removeFromCompare(id);
      logCompareAdd("3-5", id, { count: readCompare().length, removed: true });
    };
    if (!next) {
      // 디자인 메모(1개 남았을 때): 남은 1개를 빼면 비교함이 비고 들어오기 전 화면으로
      leaving.current = true;
      removeAndLog();
      leave();
      return;
    }
    removeAndLog();
    focusRemove(next.id);
    // 디자인 「1개 남았을 때」의 알림. 다른 열을 뺄 때도 같은 알림으로 되돌릴 수 있게 한다(디자인에 없음, 「남은 질문」 23)
    showToast({
      message: "비교함에서 제외했어요",
      action: {
        label: "되돌리기",
        onClick: () => {
          if (stored && restoreToCompare(stored, storeIndex))
            logCompareAdd("3-5", id, { count: readCompare().length });
          // 되돌리지 못해도(다른 탭에서 채움) 알림 띠째 사라진 버튼 대신 표로 포커스를 돌려놓는다
          requestAnimationFrame(() =>
            (
              removeRefs.current.get(id) ??
              removeRefs.current.values().next().value
            )?.focus(),
          );
          setToast(null);
        },
      },
    });
  };

  const leave = () => {
    // 디자인 메모(비우기 확인): 비우면 3-5에 들어오기 전 화면으로
    if (window.history.length > 1) router.back();
    else router.replace("/home");
  };

  // g 제품과 mL 제품이 섞이면 100g당으로는 같은 줄을 견줄 수 없어 굵게를 끄고 열마다 기준을 적는다(디자인에 없음,
  // 「남은 질문」 21). 1회 제공량으로 볼 때는 한 번 먹는 양끼리라 견준다
  const units = new Set(products.map((p) => p.unit));
  const mixed = units.size > 1 && !perServing;
  const basis = perServing
    ? "1회 제공량"
    : mixed
      ? "100g·100mL당"
      : `100${products[0]?.unit ?? "g"}당`;
  // 보이는 값. 1회 제공량은 서버가 계산한 값이고, 1회 양을 모르는 제품은 값이 없다(「안 정함」 — 「남은 질문」 24)
  const shown = (p: CompareProduct, key: CompareRowKey): number | null =>
    perServing ? p.perServing[key] : p.per100[key];
  const best = Object.fromEntries(
    ROWS.map((row) => [
      row.key,
      row.scored && !mixed
        ? bestIds(
            products.map((p) => {
              const value = shown(p, row.key);
              return {
                id: p.id,
                value: value === null ? null : roundValue(value, row.unit),
              };
            }),
            betterDirection(row.key, SCREEN_GOAL[goal]),
          )
        : new Set<string>(),
    ]),
  ) as Record<CompareRowKey, ReadonlySet<string>>;
  // 【최종】 메모: 제품이 3개 이상이면 열 폭을 132로 줄인다
  const column = products.length >= 3 ? "w-[132px]" : "w-[148px]";
  const full = compare.length >= COMPARE_MAX;

  const clearSheet = (
    <ConfirmSheet
      open={confirmOpen}
      onOpenChange={setConfirmOpen}
      dismissible
      title={`담아 둔 ${compare.length}개를 비울까요?`}
      cancelLabel="그대로 두기"
      confirmLabel="비우기"
      onConfirm={() => {
        leaving.current = true;
        clearCompare();
        compare.forEach((item) =>
          logCompareAdd("3-5", item.id, { count: 0, removed: true }),
        );
        leave();
      }}
    />
  );

  // 처음 받는 동안 · 받지 못했을 때(앞 결과가 없을 때만). 【최종】 ⑤ 「불러오기 · 비었을 때」(10149:21303 · 21425)
  if (allGone)
    return (
      <main className="flex min-h-0 flex-1 flex-col pt-40">
        <EmptyState
          title="담아 둔 제품을 비교할 수 없어요"
          description="판매가 끝나 정보가 사라진 제품이라 비교함에서 뺐어요."
          actions={
            <Button size="M" asChild>
              <Link href="/search">제품 찾아 담기</Link>
            </Button>
          }
        />
      </main>
    );

  if (compare.length >= 2 && !query.data) {
    if (query.isError)
      return (
        <main className="flex min-h-0 flex-1 flex-col pt-40">
          <EmptyState
            title="비교할 제품을 불러오지 못했어요"
            // 서버가 거절했으면(4xx) 다시 해도 같아 연결 문장을 빼고, 비교함 비우기로 빠져나가게 한다. 없어진 제품은 거절하지 않고 `missingIds`로 알려 준다
            description={
              isRejectedByServer(query.error)
                ? undefined
                : "인터넷 연결을 확인하고 다시 시도해 주세요."
            }
            actions={
              <>
                <Button size="M" onClick={() => void query.refetch()}>
                  다시 시도
                </Button>
                <Button
                  kind="tertiary"
                  size="M"
                  onClick={() => setConfirmOpen(true)}
                >
                  비교함 비우기
                </Button>
              </>
            }
          />
          {clearSheet}
        </main>
      );
    return <CompareSkeleton />;
  }

  return (
    <main className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center gap-2 pr-5 pl-3">
        <button
          type="button"
          className="flex h-11 shrink-0 items-center px-4 text-body2-bold text-text-sub"
          onClick={() => setConfirmOpen(true)}
        >
          비교함 비우기
        </button>
        {/* 디자인 메모(1개 남았을 때): 굵은 값이 없으니 설명도 없다 */}
        {products.length >= 2 && (
          <p className="min-w-0 flex-1 text-right text-caption text-text-sub">
            굵은 글씨: 목표에 더 맞는 값({basis})
            <br />
            탄수화물과 지방은 점수에 넣지 않아요
          </p>
        )}
      </div>

      {/* relative: 칸 안의 sr-only(absolute)가 이 상자를 기준으로 놓여 잘리게 한다. 없으면 문서 기준으로 놓여
          오른쪽 밖 열의 sr-only가 문서 폭을 넓힌다(모바일에서 화면이 축소돼 보임).
          【최종】 메모 · 11-23 대표 결정: 화면이 짧으면 세로로 내려 보되 맨 위 제품 이름 줄은 고정. 가로로 미는 상자 안에서는
          페이지 스크롤로 머리 줄을 붙일 수 없어, 이 상자가 남은 높이만큼만 차지하고(min-h-0) 넘치면 안에서 세로로도 스크롤한다.
          머리 줄은 sticky top, 행 이름 열은 sticky left, 두 쪽이 만나는 왼쪽 위 칸은 둘 다 */}
      <div
        className="relative min-h-0 [scrollbar-width:none] overflow-auto"
        ref={scrollerRef}
        onScroll={(event) => {
          const el = event.currentTarget;
          const start = el.scrollLeft / el.scrollWidth;
          const size = el.clientWidth / el.scrollWidth;
          // 가로 스크롤 표시만 위한 값이라 세로로 내릴 때는(값이 같으면) 다시 그리지 않는다
          setScroll((prev) =>
            prev.start === start && prev.size === size ? prev : { start, size },
          );
        }}
      >
        {/* 열을 내용 높이로 두는 줄. 높이가 정해진 flex 상자에 열을 바로 두면 열이 보이는 높이로 줄어(stretch) 행 이름 열 바탕 ·
            sticky 범위 · 「+ 제품 추가」 누르는 곳이 잘린다. w-max: 상자 폭으로 잡히면 행 이름 열의 sticky left가 그 폭에서 풀린다 */}
        <div className="flex w-max">
          {/* 행 이름 열. 옆으로 밀어도 왼쪽에 남는다 */}
          <div
            className={cn(
              "sticky left-0 z-10 w-[90px] shrink-0 bg-bg-page",
              // 【최종】 4개 담았을 때 그림의 그림자. 3개는 그림이 없어 열 폭(132)과 같은 문턱으로 정했다.
              // 2개일 때도 끝의 「+ 제품 추가」 열이 화면을 넘지만 【최종】 그림에는 그림자가 없다
              products.length > 2 && "shadow-[4px_0_8px_rgba(0,0,0,0.08)]",
            )}
          >
            <div
              className={cn(
                "sticky top-0 z-10 flex items-end border-b border-line-default bg-bg-page pb-3 pl-7 text-body2 text-text-sub",
                headerHeight,
              )}
            >
              {basis}
            </div>
            <div className="flex h-20 items-center border-b border-line-default bg-bg-band pl-4 text-body2 text-text-sub">
              점수
            </div>
            {ROWS.map((row) => (
              <div
                key={row.key}
                className="ml-4 flex h-13 items-center border-b border-line-default text-body2 text-text-sub"
              >
                {row.label}
              </div>
            ))}
            <div className="h-[54px]" />
          </div>

          {products.map((p) => (
            <section
              key={p.id}
              aria-label={p.name}
              className={cn("shrink-0", column)}
            >
              <ProductLink
                href={`/product/${p.id}`}
                className={cn(
                  // 세로로 내려도 위에 남는다. 가로로 밀면 행 이름 열(z-10) 밑으로 들어간다
                  "sticky top-0 z-[5] flex flex-col items-center gap-1.5 border-b border-line-default bg-bg-page px-2.5 pt-2.5 focus-visible:-outline-offset-2",
                  headerHeight,
                )}
              >
                {/* 꼬리표 자리. 단위가 섞였을 때만 이 열의 기준을 적는다 */}
                <span className="h-5 text-caption text-text-sub">
                  {mixed && `100${p.unit}당`}
                </span>
                <Thumb>
                  <ComparePhoto key={p.image} src={p.image} />
                </Thumb>
                {p.brand && (
                  <span className="w-full truncate text-center text-[12px] leading-5 text-text-sub">
                    {p.brand}
                  </span>
                )}
                <span className="line-clamp-2 w-full text-center text-body2-medium wrap-anywhere break-keep text-text-strong">
                  {p.name}
                </span>
                {perServing && (
                  <span className="w-full truncate text-center text-caption text-text-sub">
                    {p.serving === null
                      ? "1회 제공량 표시 없음"
                      : `1회 제공량 ${p.serving}${p.unit}`}
                  </span>
                )}
              </ProductLink>
              <div className="flex h-20 flex-col items-center justify-center gap-1 border-b border-line-default bg-bg-band">
                {p.score !== null && p.band !== null ? (
                  <>
                    <ScoreRing score={p.score} band={p.band} size="M" />
                    <span className="text-caption-bold text-text-strong">
                      {SCORE_BAND_LABEL[p.band]}
                    </span>
                  </>
                ) : p.excluded ? (
                  <span className="text-center text-[12px] leading-[18px] font-semibold text-text-sub">
                    점수를 매기지 않는
                    <br />
                    카테고리
                  </span>
                ) : (
                  // 담은 뒤 점수가 빠진 제품(【최종】 10162:17862)
                  <span className="flex h-6 items-center rounded-full bg-line-default px-2 text-[12px] leading-4 font-bold text-text-sub">
                    점수 없음
                  </span>
                )}
              </div>
              {ROWS.map((row) => {
                const value = shown(p, row.key);
                return (
                  <div
                    key={row.key}
                    className="flex h-13 items-center justify-center border-b border-line-default px-1.5"
                  >
                    {value === null ? (
                      // 디자인 메모: 값이 없는 칸은 회색 「표시 없음」. 1회 제공량을 몰라 못 구한 값은 「1회 제공량 표시 없음」(【최종】 3-5 1회 제공량 메모 · COMP_002)
                      <span className="text-body2 text-text-disabled">
                        {/* 열 단위로 그려 화면 읽기가 줄 이름을 모르니 칸마다 붙인다 */}
                        <span className="sr-only">{row.label} </span>
                        {perServing &&
                        p.serving === null &&
                        p.per100[row.key] !== null
                          ? "1회 제공량 표시 없음"
                          : "표시 없음"}
                      </span>
                    ) : (
                      <span
                        className={cn(
                          "text-body1",
                          best[row.key].has(p.id)
                            ? "font-bold text-text-strong"
                            : "text-text-body",
                        )}
                      >
                        <span className="sr-only">{row.label} </span>
                        {formatValue(value, row.unit)}
                        {best[row.key].has(p.id) && (
                          <span className="sr-only">, 목표에 더 맞음</span>
                        )}
                      </span>
                    )}
                  </div>
                );
              })}
              <div className="flex h-[54px] items-center justify-center">
                <Button
                  type="button"
                  kind="tertiary"
                  size="S"
                  aria-label={`${p.name} 제외하기`}
                  ref={(el) => {
                    if (el) removeRefs.current.set(p.id, el);
                    else removeRefs.current.delete(p.id);
                  }}
                  onClick={() => remove(p.id)}
                >
                  제외하기
                </Button>
              </div>
            </section>
          ))}

          {/* 끝 열 「+ 제품 추가」(열 전체를 누름). 점수 줄 회색 바탕은 이 열까지 잇는다 */}
          <AddColumn
            className={column}
            full={full}
            // 1개만 담았으면 서버가 비교하지 않아 열이 없거나(처음부터 1개) 앞 결과의 1개다
            needMore={compare.length === 1}
            headerHeight={headerHeight}
            // 점수를 매기지 않는 분류는 랭킹에서 숨긴 분류라(백엔드 `CategorySeeder`) 2-2를 열 수 없다. 개수에는 넣는다
            category={majorityCategory(
              products.map((p) => (p.excluded ? null : p.category)),
            )}
            onFull={() =>
              showToast({
                message: "4개가 다 찼어요. 하나를 제외하면 더 담을 수 있어요",
              })
            }
          />
        </div>
      </div>

      {/* 가로 스크롤 표시(옆에 더 있음). 【최종】 메모: 제품이 2개일 때도 늘 둔다 */}
      <div aria-hidden className="px-5 pt-2">
        <div className="relative h-[3px] overflow-hidden rounded-full bg-line-default">
          <div
            className="absolute inset-y-0 rounded-full bg-icon-sub"
            style={{
              left: `${scroll.start * 100}%`,
              width: `${scroll.size * 100}%`,
            }}
          />
        </div>
      </div>

      {/* 내부 회의: 왼쪽 아래 켜고 끄기. 화면 아래에 붙인다 */}
      <div className="mt-auto px-5 py-3">
        {/* 설명은 label 밖에 두어 스위치 이름이 「1회 제공량으로 보기」로 고정되게 하고, describedby로 잇는다 */}
        <label className="flex cursor-pointer items-start gap-2">
          <Toggle
            checked={perServing}
            onChange={(event) => setPerServing(event.target.checked)}
            aria-describedby={perServing ? servingNoteId : undefined}
          />
          <span className="pt-1 text-body2-medium text-text-strong">
            1회 제공량으로 보기
          </span>
        </label>
        {perServing && (
          // 스위치 폭(48) + 간격(8)만큼 들여 이름 아래에 맞춘다
          <p id={servingNoteId} className="pl-14 text-caption text-text-sub">
            1회 제공량은 제품마다 달라요. 점수는 그대로예요.
          </p>
        )}
      </div>

      {clearSheet}
      {toast && (
        <Toast key={toast.key} message={toast.message} action={toast.action} />
      )}
    </main>
  );
}

/*
 * 「+ 제품 추가」 열. 【최종】 메모: 담긴 제품의 과반 중분류로 연 2-2(`majorityCategory`, 기본 정렬), 과반이 없으면
 * 하단 탭 「랭킹」과 같은 화면(`?from=tab`, 마지막에 본 중분류). 4개가 찼으면 이동하지 않고 알림만.
 */
function AddColumn({
  className,
  full,
  needMore,
  headerHeight,
  category,
  onFull,
}: {
  className: string;
  /** 담긴 제품의 과반 중분류 코드. 없으면 null */
  category: string | null;
  full: boolean;
  /** 제품이 1개면 「비교하려면 하나 더 담아 주세요」를 함께(디자인 메모 1개 남았을 때) */
  needMore: boolean;
  headerHeight: string;
  onFull: () => void;
}) {
  const layout = (
    <>
      <span
        aria-hidden
        className={cn(
          "sticky top-0 z-[5] block border-b border-line-default bg-bg-page",
          headerHeight,
        )}
      />
      <span
        aria-hidden
        className="block h-20 border-b border-line-default bg-bg-band"
      />
      <span className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-center">
        {needMore && (
          <span className="text-body2 text-text-sub">
            비교하려면
            <br />
            하나 더 담아 주세요
          </span>
        )}
        <span className="text-body1-bold text-brand-link">+ 제품 추가</span>
      </span>
    </>
  );
  const columnClass = cn("relative block shrink-0 self-stretch", className);

  return full ? (
    <button type="button" className={columnClass} onClick={onFull}>
      {layout}
    </button>
  ) : (
    <Link
      href={
        category
          ? rankingHref(category, { sort: DEFAULT_RANKING_SORT })
          : "/ranking?from=tab"
      }
      className={columnClass}
    >
      {layout}
    </Link>
  );
}

/** 열 머리 사진. 사진이 없거나 주소가 깨지면 3-2 「사진이 없을 때」 그림(작은 칸은 글 없이) */
function ComparePhoto({ src }: { src: string | null }) {
  const [broken, setBroken] = useState(false);
  if (!src || broken)
    return (
      <Image
        src="/common/no-photo.png"
        width={64}
        height={64}
        sizes="64px"
        alt=""
      />
    );
  return (
    // 서버 사진 주소라 next/image 허용 도메인을 정하기 전까지 img로 둔다
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" onError={() => setBroken(true)} />
  );
}

/*
 * 처음 받는 동안 회색 뼈대(【최종】 10149:21303, 3-2 불러오는 중과 같은 색). 제품 열 2개(사진 56 · 글 두 줄)와 성분 7줄.
 * 1초 미만은 아무것도 띄우지 않는다(공통 LoadingState)
 */
function CompareSkeleton() {
  return (
    <main className="flex min-h-0 flex-1 flex-col">
      <LoadingState
        skeleton={
          <>
            <div className="flex pl-[90px]">
              {[0, 1].map((i) => (
                <div
                  key={i}
                  className="flex w-[148px] flex-col items-center pt-3"
                >
                  <Skeleton className="size-14 rounded-lg" />
                  <Skeleton className="mt-2.5 h-2.5 w-20 rounded-[4px]" />
                  <Skeleton className="mt-2 h-3 w-[92px] rounded-[4px]" />
                </div>
              ))}
            </div>
            <div className="flex flex-col gap-[38px] pt-[30px]">
              {Array.from({ length: 7 }, (_, i) => (
                <div key={i} className="flex items-center">
                  <Skeleton className="ml-4 h-3 w-[52px] rounded-[4px]" />
                  <Skeleton className="ml-[62px] h-3 w-[68px] rounded-[4px]" />
                  <Skeleton className="ml-20 h-3 w-[68px] rounded-[4px]" />
                </div>
              ))}
            </div>
          </>
        }
      />
    </main>
  );
}
