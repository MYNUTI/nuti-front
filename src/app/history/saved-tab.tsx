"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";

import { GOAL_LABEL, SCREEN_GOAL } from "@/app/my/goals";
import { Button } from "@/components/common/button";
import { EmptyState, ErrorState } from "@/components/common/empty-state";
import { Notice } from "@/components/common/notice";
import {
  ProductCard,
  type ProductCardInput,
} from "@/components/common/product-card";
import { Toast } from "@/components/common/toast";
import { IconHeart, IconHeartFill } from "@/components/icons";
import { useIsLoggedIn } from "@/lib/auth/session";
import { useDeviceGoal } from "@/lib/goal/device";
import type { Goal } from "@/lib/goal/types";
import { logEvent } from "@/lib/logging/track";
import {
  savedQueries,
  useRemoveSavedProduct,
  useSaveProduct,
} from "@/lib/saved/queries";

import { CompareStrip, EmptyLoginLink } from "./history-parts";
import { BAND_GRADE } from "./history-row";
import { toSavedCards } from "./saved-cards";
import { logProductSave } from "@/components/product/save-log";
import {
  REMOVE_FAILED,
  SAVE_FAILED,
  SAVE_REMOVED,
  saveFailure,
} from "@/components/product/save-messages";
import { LoadingText } from "@/components/common/loading-line";

function logSave(item: ProductCardInput, removed = false) {
  logProductSave("4-4", item.id, {
    grade: item.band && BAND_GRADE[item.band],
    removed,
  });
}

/*
 * 4-4 내 기록 — 즐겨찾기(【최종】 ⑧ 9306:22412 · 아직 없을 때 22493).
 * 비교함 줄, 「즐겨찾기 n개, 다이어트 목표」, 로그인 권유(로그인하지 않았을 때), 3열 사진 카드(홈 · 검색과 같은 카드,
 * ♡는 사진 오른쪽 위). 「더 맞는 제품」 줄은 없다(4-1에만).
 * - 카드 → 3-2. ♡ → 즐겨찾기 해제 — 카드가 빠지고 「저장을 풀었어요」 · 되돌리기(기능명세 「저장(♡), 즐겨찾기」, 그림 없음)
 * - 0개면 「아직 즐겨찾기한 제품이 없어요」, 못 불러오면 「기록을 불러오지 못했어요」(기능명세 COMP_006). 미리 보기 `?state=empty · error`
 * 목록은 `GET /me/saved-products`(즐겨찾기한 순, 20개씩)다. ♡를 누르면 카드를 바로 빼고 즐겨찾기 API로 해제한다(실패하면 되돌려
 * 놓는다). 되돌리기는 `restore`로 다시 저장해 목록의 원래 자리로 돌아온다(COMP_006).
 * 처음 불러오는 동안 · 다음 페이지 실패는 4-1과 같은 한 줄.
 */
export function SavedTab({
  serverGoal,
  preview,
}: {
  /** 서버가 기기 쿠키로 읽은 내 목표. 브라우저에서는 기기 목표(`useDeviceGoal`)를 따른다 */
  serverGoal: Goal;
  /** 미리 보기 주소 값 `?state=empty · error` */
  preview: "empty" | "error" | null;
}) {
  const goal = useDeviceGoal() ?? serverGoal;
  const loggedIn = useIsLoggedIn();
  const list = useInfiniteQuery(savedQueries.list(goal));
  // 훅 하나를 모든 카드가 같이 쓰고 `mutateAsync`로 받는다. 카드마다 훅을 두면 ♡를 누르자마자 카드를 빼서(부품이 떨어져)
  // `mutate`에 넘긴 콜백이 불리지 않고, `mutate`를 훅 하나로 여러 번 부르면 콜백은 마지막 호출에만 불린다.
  // `isPending`은 목록을 다시 받을 때까지 이어져 그것으로 막으면 연달아 뺄 수 없어, 같은 카드만 막는다(`hidden`)
  const restore = useSaveProduct({ screenNotice: true, restore: true });
  const remove = useRemoveSavedProduct({ screenNotice: true });
  // 해제를 보냈거나 끝나 목록에서 뺀 카드. 서버 목록을 다시 받아 빠질 때까지 화면에서 먼저 뺀다
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set());
  // 풀었을 때(item이 있으면 되돌리기) · 실패했을 때의 알림
  const [removed, setRemoved] = useState<{
    item: ProductCardInput | null;
    message: string;
    key: number;
  } | null>(null);
  const toastKey = useRef(0);
  const heading = useRef<HTMLParagraphElement>(null);
  const empty = useRef<HTMLDivElement>(null);
  const hearts = useRef(new Map<string, HTMLButtonElement>());
  const sentinel = useRef<HTMLDivElement>(null);

  const {
    data,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    fetchNextPage,
  } = list;
  // 실패한 다음 페이지는 「다시 시도」로만 다시 부른다(4-1과 같다)
  const canFetchMore =
    hasNextPage && !isFetchingNextPage && !isFetchNextPageError;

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

  useEffect(() => {
    if (!preview) logEvent("saved_list_view", { screen: "4-4" });
  }, [preview]);

  const { items, count } = toSavedCards(data?.pages ?? [], hidden, goal);
  const goalLabel = GOAL_LABEL[SCREEN_GOAL[goal]];

  // 마지막 카드를 빼면 개수 문장도 사라지므로 빈 상태 안내로 옮긴다
  useEffect(() => {
    if (count === 0 && removed) empty.current?.focus();
  }, [count, removed]);

  const hide = (id: string, on: boolean) =>
    setHidden((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });

  // 해제 · 되돌리기는 목록을 다시 받은 뒤에 끝난다(lib `savedMutations`가 목록 무효화를 기다린다). 알림도 그때 뜬다
  const onRemove = (item: ProductCardInput) => {
    if (hidden.has(item.id)) return;
    hide(item.id, true);
    // 누른 ♡가 카드와 함께 사라지므로 늘 남는 개수 문장으로 옮긴다
    heading.current?.focus();
    remove
      .mutateAsync(item.id)
      .then(() => {
        logSave(item, true);
        toastKey.current += 1;
        setRemoved({
          item,
          message: SAVE_REMOVED,
          key: toastKey.current,
        });
      })
      // 빼지 못했으면 카드를 다시 보인다
      .catch((error: unknown) => {
        hide(item.id, false);
        notifyFailure(error, REMOVE_FAILED);
      });
  };

  const notifyFailure = (error: unknown, fallback: string) => {
    const message = saveFailure(error, fallback);
    if (!message) return;
    toastKey.current += 1;
    setRemoved({ item: null, message, key: toastKey.current });
  };

  const undo = () => {
    if (!removed?.item) return;
    const { item } = removed;
    const { id } = item;
    // 알림 띠가 누른 버튼째 사라지므로 저장이 끝날 때까지 늘 남는 곳(개수 문장, 0개면 빈 상태)에 둔다
    (heading.current ?? empty.current)?.focus();
    setRemoved(null);
    restore
      .mutateAsync(id)
      .then(() => {
        logSave(item);
        hide(id, false);
        // 되돌린 카드의 ♡로 포커스를 돌려놓는다(3-2 · 3-5와 같음)
        requestAnimationFrame(() => hearts.current.get(id)?.focus());
      })
      // 다시 저장하지 못했으면 해제된 그대로라 카드를 숨긴 채 둔다
      .catch((error: unknown) => notifyFailure(error, SAVE_FAILED));
  };

  const toast = removed && (
    <Toast
      key={removed.key}
      message={removed.message}
      action={removed.item ? { label: "되돌리기", onClick: undo } : undefined}
    />
  );

  const state =
    preview ??
    (data
      ? count === 0
        ? "empty"
        : "ok"
      : list.isError
        ? "error"
        : "loading");

  if (state === "error")
    return (
      <ErrorState
        title="기록을 불러오지 못했어요"
        retryKind="secondary"
        onRetry={() => void list.refetch()}
      />
    );

  if (state === "loading")
    // 그린 화면이 없어 4-1 · 2-4와 같은 한 줄로 둔다
    return (
      <div className="flex h-12 items-center justify-center pt-5">
        <p role="status" className="text-body2 text-text-sub">
          <LoadingText />
        </p>
      </div>
    );

  if (state === "empty")
    return (
      <div ref={empty} tabIndex={-1} className="flex flex-col outline-none">
        <EmptyState
          title="아직 즐겨찾기한 제품이 없어요"
          description={
            <>
              제품 화면에서{" "}
              <IconHeart aria-hidden className="inline size-3.5 align-[-2px]" />
              <span className="sr-only">하트</span>를 누르면
              <br />
              여기에 모여요.
            </>
          }
          className="pb-0"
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
        {toast}
      </div>
    );

  return (
    <>
      <CompareStrip />
      <p
        ref={heading}
        tabIndex={-1}
        className="px-5 pt-3 pb-1 text-body2 text-text-sub outline-none"
      >
        즐겨찾기 {count}개, {goalLabel} 목표
      </p>
      {/* 기능명세 COMP_006(12-13): 로그인했으면 숨긴다 */}
      {!loggedIn && (
        <div className="flex items-center gap-2 px-5 py-3">
          <Notice className="flex-1 rounded-md px-3.5">
            로그인하면 폰을 바꿔도 기록이 남아요
          </Notice>
          <Link
            href="/login"
            className="flex h-9 shrink-0 items-center px-3 text-body2-medium text-brand-link"
          >
            로그인
          </Link>
        </div>
      )}
      <ul className="grid grid-cols-3 gap-x-2.5 gap-y-5 px-5 pt-1 pb-5">
        {items.map((item) => (
          <li key={item.id} className="relative min-w-0">
            <ProductCard
              product={item}
              fluid
              onClick={() => logEvent("saved_product_tap", { screen: "4-4" })}
            />
            {/* 카드 링크 밖에 얹는다(링크 안에 버튼을 둘 수 없음). 사진 오른쪽 위 36 */}
            <button
              type="button"
              ref={(element) => {
                if (element) hearts.current.set(item.id, element);
                else hearts.current.delete(item.id);
              }}
              aria-label={`${item.name} 즐겨찾기 해제`}
              onClick={() => onRemove(item)}
              className="absolute top-px right-px flex size-9 items-center justify-center text-accent-pink [&_svg]:size-[22px]"
            >
              <IconHeartFill aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      {hasNextPage && (
        <div
          ref={sentinel}
          className="flex h-12 items-center justify-center gap-1"
        >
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
      {toast}
    </>
  );
}
