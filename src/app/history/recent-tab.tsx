"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";

import { GOAL_LABEL, SCREEN_GOAL } from "@/app/my/goals";
import { Button } from "@/components/common/button";
import { EmptyState, ErrorState } from "@/components/common/empty-state";
import {
  SCORE_BAND_LABEL,
  ScoreRing,
  type ScoreBand,
} from "@/components/common/score-ring";
import { LabelLink } from "@/components/common/label-link";
import { SortSheet } from "@/components/common/sort-sheet";
import { StatusTag } from "@/components/common/status-tag";
import { Thumb } from "@/components/common/thumb";
import {
  IconChevronDown,
  IconClose,
  IconHeart,
  IconHeartFill,
} from "@/components/icons";
import { useDeviceGoal } from "@/lib/goal/device";
import type { Goal } from "@/lib/goal/types";
import { historyQueries } from "@/lib/history/queries";
import { logEvent } from "@/lib/logging/track";
import { useRemoveSavedProduct, useSaveProduct } from "@/lib/saved/queries";
import { Toast } from "@/components/common/toast";
import { logProductSave } from "@/components/product/save-log";
import {
  REMOVE_FAILED,
  SAVE_FAILED,
  SAVE_REMOVED,
  saveFailure,
} from "@/components/product/save-messages";
import { cn, isRemoteImage } from "@/lib/utils";
import { ProductLink } from "@/components/common/product-link";
import { LoadingText } from "@/components/common/loading-line";

import { groupByDay } from "./history-days";
import { CompareStrip, EmptyLoginLink } from "./history-parts";
import {
  BAND_GRADE,
  bandGrades,
  toHistoryRow,
  type HistoryRowItem,
} from "./history-row";

const DOT: Record<ScoreBand, string> = {
  1: "bg-score-ring-1",
  2: "bg-score-ring-2",
  3: "bg-score-ring-3",
  4: "bg-score-ring-4",
  5: "bg-score-ring-5",
};

// 「점수가 중간인 제품 n개」(메모)처럼 문장에 넣을 꼴
const BAND_PHRASE: Record<ScoreBand, string> = {
  1: "매우 높은",
  2: "높은",
  3: "중간인",
  4: "낮은",
  5: "매우 낮은",
};

const BAND_VALUES = [1, 2, 3, 4, 5] as const;

const BAND_OPTIONS = [
  { value: "all", label: "전체" },
  ...BAND_VALUES.map((band) => ({
    value: String(band),
    label: SCORE_BAND_LABEL[band],
    mark: (
      <span aria-hidden className={cn("size-2.5 rounded-full", DOT[band])} />
    ),
  })),
];

/*
 * 4-1 내 기록 — 최근 본 제품(【최종】 ⑧ 9306:22370 · 점수 고르기 22735 · 점수로 거를 때 22608 · 아직 없을 때 22477).
 * 비교함 줄(담긴 게 있을 때 → 3-5), 「최근 본 제품 n개, 다이어트 목표」 + 「점수: 전체 ▾」(→ 점수별로 보기 시트),
 * 날짜별 줄(사진 · 브랜드 · 이름 · 점수 링 또는 「점수 없음」 · ♡).
 * - 줄 → 3-2(점수 없음은 3-6 전체 화면). 중간 이하 줄 아래 「더 맞는 제품 n개 ›」(→ 3-4), 점수 없음 줄 아래
 *   「영양성분표 찍고 점수 보기 ›」(→ 3-7)
 * - 구간을 고르면 그 구간만(점수 없음은 빠짐), 버튼이 「점수: 중간 ✕」 — 글자는 시트, ✕는 전체로
 * - 거른 결과가 0개면 「점수가 중간인 제품 0개」와 「전체 보기」(메모, 그림 없음)
 * 목록은 `GET /me/history`(제품별 마지막으로 본 순, 12개씩)다. 구간은 서버 등급 거르기(`grade`)로 보내 아직 받지 않은
 * 페이지까지 거른다. ♡는 즐겨찾기 API로 넣고 뺀다.
 * 처음 불러오는 동안 · 다음 페이지 실패는 그린 화면이 없어 2-4 검색과 같은 한 줄(API 플랜 「남은 질문」).
 */
export function RecentTab({
  serverGoal,
  preview,
}: {
  /** 서버가 기기 쿠키로 읽은 내 목표. 브라우저에서는 기기 목표(`useDeviceGoal`)를 따른다 */
  serverGoal: Goal;
  /** 미리 보기 주소 값 `?state=empty · error` */
  preview: "empty" | "error" | null;
}) {
  // 구간은 주소(`?band=`)에서 읽고, 고를 때는 주소만 고친다(`replaceState`는 `useSearchParams`와 이어진다). 서버가
  // 구간을 쓰지 않아 다시 받을 필요가 없고(목록은 브라우저가 부른다), 다시 받으면 같은 화면이라 뼈대도 없이 응답까지
  // 앞 구간이 남는다. 주소에서 읽어 하단 탭 「기록」처럼 `/history`로 다시 와도 화면과 주소가 맞는다(API 플랜 12-25)
  const bandParam = useSearchParams().get("band");
  const band = BAND_VALUES.find((b) => String(b) === bandParam) ?? null;
  const [sheetOpen, setSheetOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const sentinel = useRef<HTMLDivElement>(null);

  // ♡ 알림(기능명세 RTN_001 「풀면 되돌리기 알림」 · COMP_006 실패 문장). 저장 성공은 이미 기록 탭이라 알리지 않는다
  const [toast, setToast] = useState<{
    key: number;
    message: string;
    undoItem?: HistoryRowItem;
  } | null>(null);
  const hearts = useRef(new Map<string, HTMLButtonElement>());
  const restore = useSaveProduct({ screenNotice: true, restore: true });
  const showToast = (message: string, undoItem?: HistoryRowItem) =>
    setToast((prev) => ({ key: (prev?.key ?? 0) + 1, message, undoItem }));
  const showFailure = (error: unknown, fallback: string) => {
    const message = saveFailure(error, fallback);
    if (message) showToast(message);
  };
  const undo = (item: HistoryRowItem) => {
    // 알림 띠가 누른 버튼째 사라지니 포커스를 그 줄 ♡로 돌려놓는다(4-1은 줄이 빠지지 않는다)
    hearts.current.get(item.id)?.focus();
    setToast(null);
    restore.mutateAsync(item.id).then(
      () => logSave(item),
      (error) => showFailure(error, SAVE_FAILED),
    );
  };

  const goal = useDeviceGoal() ?? serverGoal;
  const history = useInfiniteQuery({
    ...historyQueries.list(goal, bandGrades(band)),
    // 구간을 바꾸면 새 목록이 올 때까지 앞 목록을 둔다(「점수:」 버튼이 사라져 포커스를 잃지 않게)
    placeholderData: keepPreviousData,
  });
  const {
    data,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    isPlaceholderData,
    fetchNextPage,
  } = history;
  // 실패한 다음 페이지는 「다시 시도」로만 다시 부른다. 그러지 않으면 실패할 때마다 바로 다시 불러 끝없이 반복된다
  const canFetchMore =
    hasNextPage && !isFetchingNextPage && !isFetchNextPageError;

  // 끝 표시가 보이면 더 불러온다
  useEffect(() => {
    const el = sentinel.current;
    if (!el || !canFetchMore) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      void fetchNextPage();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [canFetchMore, fetchNextPage]);

  // 서버는 「마지막으로 본 순」을 건너뛸 개수(offset)로 나눠, 받는 사이 다른 곳에서 본 제품이 앞으로 오면 뒤 페이지에
  // 이미 받은 제품이 다시 온다. 처음 받은 줄만 둔다
  const seen = new Set<string>();
  const rows = (data?.pages ?? [])
    .flatMap((page) => page.items)
    .filter((item) => {
      if (seen.has(item.product.id)) return false;
      seen.add(item.product.id);
      return true;
    })
    .map((item) => toHistoryRow(item, goal));
  const groups = groupByDay(rows, new Date());
  // 거른 뒤 서로 다른 제품 수(메모). 앞 목록을 두는 동안은 새 구간의 수를 모른다
  const count = isPlaceholderData ? undefined : data?.pages[0]?.total;
  // 캐시에 남은 옛 목록이 아니라 새로 받은 수를 탭을 열 때 한 번만 보낸다
  const logged = useRef(false);
  const viewedCount = history.isFetching || history.isError ? undefined : count;
  useEffect(() => {
    if (preview || viewedCount === undefined || logged.current) return;
    logged.current = true;
    logEvent("history_view", {
      screen: "4-1",
      props: { row_count: viewedCount, band: band ?? undefined },
    });
  }, [preview, viewedCount, band]);
  const goalLabel = GOAL_LABEL[SCREEN_GOAL[goal]];
  const state =
    preview ??
    (data
      ? count === 0 && !band
        ? "empty"
        : "ok"
      : history.isError
        ? "error"
        : "loading");
  // 구간을 바꾼 뒤에만 개수 문장을 알린다(처음 열 때는 읽지 않음)
  const [announce, setAnnounce] = useState(false);

  const selectBand = (value: string) => {
    // ✕ · 「전체 보기」는 누른 버튼이 사라지므로 늘 남는 「점수:」 버튼으로 옮긴다
    trigger.current?.focus();
    setAnnounce(true);
    const next = BAND_VALUES.find((b) => String(b) === value) ?? null;
    window.history.replaceState(
      window.history.state,
      "",
      next ? `/history?band=${next}` : "/history",
    );
  };

  if (state === "error")
    return (
      <ErrorState
        title="기록을 불러오지 못했어요"
        retryKind="secondary"
        onRetry={() => void history.refetch()}
      />
    );

  if (state === "loading")
    // 그린 화면이 없어 2-4 「더 불러오는 중」과 같은 모양의 한 줄로 둔다
    return (
      <div className="flex h-12 items-center justify-center pt-5">
        <p role="status" className="text-body2 text-text-sub">
          <LoadingText />
        </p>
      </div>
    );

  if (state === "empty")
    return (
      <div className="flex flex-col items-center">
        <EmptyState
          title="아직 본 제품이 없어요"
          description={"찍거나 찾아본 제품이\n여기에 날짜별로 모여요."}
          className="w-full pb-0"
          actions={
            <>
              <Button size="M" asChild>
                <Link href="/scan">바코드 찍기</Link>
              </Button>
              <Button kind="tertiary" size="M" asChild>
                <Link href="/search">이름으로 찾기</Link>
              </Button>
            </>
          }
        />
        <EmptyLoginLink />
      </div>
    );

  const countText = count === undefined ? "" : ` ${count}개`;
  const summary = `${
    band
      ? `점수가 ${BAND_PHRASE[band]} 제품${countText}`
      : `최근 본 제품${countText}`
  }, ${goalLabel} 목표`;

  return (
    <>
      <CompareStrip />

      <div className="flex h-11 items-center justify-between pt-3 pr-2 pb-1 pl-5">
        <p className="text-body2 text-text-sub">{summary}</p>
        <p role="status" className="sr-only">
          {announce && count !== undefined ? summary : ""}
        </p>
        <div className="flex items-center">
          <button
            type="button"
            ref={trigger}
            aria-haspopup="dialog"
            onClick={() => {
              setSheetOpen(true);
              logEvent("summary_view", { screen: "4-1" });
            }}
            className={cn(
              "flex h-11 items-center gap-0.5 text-body2-medium text-text-strong",
              band ? "pl-2" : "pl-2 [&_svg]:size-4",
            )}
          >
            점수: {band ? SCORE_BAND_LABEL[band] : "전체"}
            {!band && <IconChevronDown aria-hidden />}
          </button>
          {band && (
            <button
              type="button"
              aria-label="점수 거르기 지우기"
              onClick={() => selectBand("all")}
              className="flex size-11 items-center justify-center [&_svg]:size-4"
            >
              <IconClose aria-hidden />
            </button>
          )}
        </div>
      </div>

      {count === 0 && band && (
        <div className="flex justify-center px-5 py-10">
          <Button kind="tertiary" size="M" onClick={() => selectBand("all")}>
            전체 보기
          </Button>
        </div>
      )}

      {groups.map((group) => (
        <section key={group.day} aria-labelledby={`day-${group.day}`}>
          <h2
            id={`day-${group.day}`}
            className="px-5 pt-2 pb-1 text-body2-medium text-text-sub"
          >
            {group.label}
          </h2>
          <ul>
            {group.items.map((item, i) => (
              <li key={item.id}>
                {i > 0 && (
                  <div aria-hidden className="mx-5 h-px bg-line-default" />
                )}
                <HistoryRow
                  item={item}
                  heartRef={(el) => {
                    if (el) hearts.current.set(item.id, el);
                    else hearts.current.delete(item.id);
                  }}
                  onRemoved={() => showToast(SAVE_REMOVED, item)}
                  onFailure={showFailure}
                />
              </li>
            ))}
          </ul>
        </section>
      ))}

      {hasNextPage && (
        <div
          ref={sentinel}
          className="flex h-12 items-center justify-center gap-1"
        >
          {/* 영역이 먼저 있어야 읽으므로 늘 두고 글자만 바꾼다(2-4와 같다) */}
          <p role="status" className="text-body2 text-text-sub">
            {isFetchingNextPage
              ? "더 불러오는 중"
              : isFetchNextPageError
                ? "더 불러오지 못했어요"
                : ""}
          </p>
          {isFetchNextPageError && !isFetchingNextPage && (
            <Button kind="text" size="S" onClick={() => void fetchNextPage()}>
              다시 시도
            </Button>
          )}
        </div>
      )}

      <SortSheet
        title="점수별로 보기"
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        options={BAND_OPTIONS}
        value={band ? String(band) : "all"}
        onSelect={selectBand}
      />
      {toast && (
        <Toast
          key={toast.key}
          message={toast.message}
          action={
            toast.undoItem
              ? { label: "되돌리기", onClick: () => undo(toast.undoItem!) }
              : undefined
          }
        />
      )}
    </>
  );
}

function logSave(item: HistoryRowItem, removed = false) {
  logProductSave("4-1", item.id, {
    grade: item.score && BAND_GRADE[item.score.band],
    removed,
  });
}

/*
 * 기록 한 줄. 줄 전체가 3-2 링크이고, 아래 글자 링크 · ♡는 그 위에 얹는다(링크 안에 링크를 둘 수 없어 줄 링크를
 * 줄 전체로 늘린다). ♡는 서버가 받은 뒤 기록 캐시(`setHistoryItemSaved`)를 따라 바뀐다(3-2 ♡와 같다)
 */
function HistoryRow({
  item,
  heartRef,
  onRemoved,
  onFailure,
}: {
  item: HistoryRowItem;
  heartRef: (el: HTMLButtonElement | null) => void;
  /** ♥를 풀었을 때(「저장을 풀었어요」 + 되돌리기) */
  onRemoved: () => void;
  onFailure: (error: unknown, fallback: string) => void;
}) {
  // 실패 문장은 이 화면이 띄운다(3-2 · 4-4와 같다, 공통 알림 띠는 끈다)
  const save = useSaveProduct({ screenNotice: true });
  const remove = useRemoveSavedProduct({ screenNotice: true });
  const pending = save.isPending || remove.isPending;
  const saved = item.saved;
  // 보내는 동안은 여기서 막는다. disabled로 막으면 키보드 포커스가 빠진다.
  // 화면을 떠나도 저장 이벤트를 남기게 `mutateAsync`의 결과로 잇는다(3-2와 같다)
  const onToggleSave = () => {
    if (pending) return;
    if (saved)
      remove.mutateAsync(item.id).then(
        () => {
          logSave(item, true);
          onRemoved();
        },
        (error) => onFailure(error, REMOVE_FAILED),
      );
    else
      save.mutateAsync(item.id).then(
        () => logSave(item),
        (error) => onFailure(error, SAVE_FAILED),
      );
  };
  return (
    <div className="relative flex items-center pr-3">
      <div className="flex min-w-0 flex-1 items-center gap-3 py-2 pr-1 pl-5">
        <Thumb>
          {item.image && (
            <Image
              src={item.image}
              width={128}
              height={128}
              sizes="64px"
              alt=""
              unoptimized={isRemoteImage(item.image)}
            />
          )}
        </Thumb>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          {item.brand && (
            <span className="truncate text-body2 text-text-sub">
              {item.brand}
            </span>
          )}
          <ProductLink
            href={item.href}
            className="line-clamp-2 text-body1-medium wrap-anywhere break-keep text-text-strong after:absolute after:inset-0"
          >
            {item.name}
          </ProductLink>
          {/* 3-4 · 3-7은 `generateMetadata`가 없어 일반 링크로 미리 불러온다(각 화면 뼈대가 바로 뜬다) */}
          {item.more &&
            (item.score ? (
              <Link
                href={item.more.href}
                className="relative z-10 self-start text-body2 text-brand-link"
              >
                {item.more.label} <span aria-hidden>›</span>
              </Link>
            ) : (
              <LabelLink
                href={item.more.href}
                className="relative z-10 self-start text-left text-body2 text-text-sub"
              >
                {item.more.label} <span aria-hidden>›</span>
              </LabelLink>
            ))}
        </div>
        {item.score ? (
          <ScoreRing score={item.score.value} band={item.score.band} size="S" />
        ) : (
          <StatusTag status="noScore" />
        )}
      </div>
      <button
        ref={heartRef}
        type="button"
        aria-pressed={saved}
        aria-disabled={pending}
        aria-label={`${item.name} 즐겨찾기`}
        onClick={onToggleSave}
        className="relative z-10 flex size-11 shrink-0 items-center justify-center [&_svg]:size-6"
      >
        {saved ? (
          <IconHeartFill aria-hidden className="text-accent-pink" />
        ) : (
          <IconHeart aria-hidden className="text-icon-default" />
        )}
      </button>
    </div>
  );
}
