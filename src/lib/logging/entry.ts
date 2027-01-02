import type { RankingEntry } from "@/lib/logging/types";

const ENTRIES: [RegExp, RankingEntry][] = [
  [/^\/home$/, "home"],
  [/^\/search$/, "search"],
  [/^\/product\//, "result"],
  [/^\/ranking(\/|$)/, "ranking"],
  [/^\/compare$/, "compare"],
  [/^\/history$/, "history"],
  [/^\/my(\/|$)/, "my"],
];

/*
 * 앱 안에서 바로 전에 본 화면. 새로 고치거나 주소로 열면 비어 있다(`direct`).
 * 화면의 effect가 `trackPath`보다 먼저 돌 수도 있어, 읽는 쪽은 지금 주소가 이미 적혔는지 보고 고른다
 */
let current: string | null = null;
let previous: string | null = null;
let returned = false;
/** 보던 화면으로 돌아가는 중이고 아직 새 주소가 적히지 않았다 */
let returning = false;
/** 다른 화면으로 넘기려고 잠깐 거치는 주소 */
let passing: string | null = null;

/** 주소의 경로가 바뀔 때마다 부른다 */
export function trackPath(pathname: string) {
  if (pathname === current) return;
  if (current === passing) passing = null;
  else previous = current;
  current = pathname;
  returned = returning;
  returning = false;
}

/**
 * 보던 화면으로 돌아간다(뒤로 · 앞으로, 5-2에서 목표를 바꾼 뒤). 경로가 그대로면(「?」 뒤만 바뀜) 화면을 옮긴 것이 아니다
 */
export function trackReturn(pathname: string) {
  returning = pathname !== current;
}

/** 이 주소는 다른 화면으로 넘기는 중이라 들어온 화면으로 치지 않는다 */
export function passThrough(pathname: string) {
  passing = pathname;
}

/** 이 화면에 들어온 곳. 보던 화면으로 돌아왔으면 새로 연 것이 아니라 null */
export function entryOf(pathname: string): RankingEntry | null {
  const tracked = pathname === current;
  if (tracked ? returned : returning) return null;
  const from = tracked || current === passing ? previous : current;
  if (from === null) return "direct";
  return ENTRIES.find(([path]) => path.test(from))?.[1] ?? "other";
}
