"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

const SHOW_AFTER_MS = 1_000;

/** 기다림을 시작한 지 `elapsed`가 지났을 때 글자를 넣기까지 남은 시간 */
export function loadingTextDelay(elapsed: number): number {
  return Math.max(0, SHOW_AFTER_MS - elapsed);
}

// 뼈대(loading.tsx) → 화면 안 로딩, 기록 탭 전환 → 새 탭처럼 바로 이어지는 「불러오는 중」은 한 번의 기다림이라 시작 시각을
// 이어 쓴다(새로 1초를 세면 글자가 보였다가 사라졌다 다시 나타난다). 앞 줄이 내려가고 뒤 줄이 붙는 일은 같은 커밋에서 일어나
// 0ms 뒤에 화면에 줄이 하나도 없을 때만 시작 시각을 비운다
let waitingSince: number | null = null;
let mountedCount = 0;
let resetTimer: ReturnType<typeof setTimeout> | undefined;

/**
 * 서버가 그려 보낸 줄이면 기다림은 첫 화면이 보인 때 시작했다(effect는 하이드레이션 뒤에야 실행돼 그만큼 늦다).
 * 첫 화면 시각이 아직 없으면(그리기 전에 하이드레이션됨 · 모르는 브라우저) 지금부터 센다 — 이동을 시작한 때로 세면 서버
 * 응답이 느렸을 때 글자가 바로 번쩍인다
 */
export function firstPaintAt(): number {
  const paint = performance.getEntriesByName("first-contentful-paint")[0];
  return paint?.startTime ?? performance.now();
}

const noSubscribe = () => () => {};

/**
 * 「불러오는 중」 글자. 【최종】 ⑩ 공통 메모 「1초 미만이면 아무것도 띄우지 않음(모든 화면 공통)」이라 기다림이 1초를 넘으면
 * 보인다(빨리 끝나면 깜빡이지 않게). 주소를 바로 열면 서버가 나머지를 보내는 동안 effect가 실행되지 않아 CSS 시간
 * (`loading-text`, globals.css)이 켜고, effect가 실행되면 이어 센 시각에 JS가 켠다. 화면 읽기 글자는 JS만 넣는다 —
 * 감싸는 알림 영역(`role="status"`)은 쓰는 쪽이 처음부터 둔다
 */
export function LoadingText() {
  const [shown, setShown] = useState(false);
  const hydrating = useSyncExternalStore(
    noSubscribe,
    () => false,
    () => true,
  );
  const [fromServer] = useState(hydrating);
  useEffect(() => {
    clearTimeout(resetTimer);
    mountedCount += 1;
    waitingSince ??= fromServer ? firstPaintAt() : performance.now();
    const timer = setTimeout(
      () => setShown(true),
      loadingTextDelay(performance.now() - waitingSince),
    );
    return () => {
      clearTimeout(timer);
      mountedCount -= 1;
      if (mountedCount === 0)
        resetTimer = setTimeout(() => {
          waitingSince = null;
        }, 0);
    };
  }, [fromServer]);
  return (
    <>
      <span aria-hidden className={shown ? undefined : "loading-text"}>
        불러오는 중
      </span>
      {shown && <span className="sr-only">불러오는 중</span>}
    </>
  );
}

/*
 * 「불러오는 중」 한 줄(그린 화면이 없는 목록 로딩, 2-4 「더 불러오는 중」과 같은 모양). 글자는 1초 뒤(`LoadingText`).
 * M — 기록 · 검색 · 비교 목록 · S — 랭킹 · 홈 구역의 작은 한 줄
 */
export function LoadingLine({ size = "M" }: { size?: "M" | "S" }) {
  if (size === "S")
    return (
      <p
        role="status"
        className="py-3 text-center text-[13px] leading-4 text-text-sub"
      >
        <LoadingText />
      </p>
    );
  return (
    <div className="flex h-12 items-center justify-center pt-5">
      <p role="status" className="text-body2 text-text-sub">
        <LoadingText />
      </p>
    </div>
  );
}
