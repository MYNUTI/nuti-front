import {
  IDENTITY_COOKIES,
  readCookie,
  touchSessionId,
} from "@/lib/api/identity";
import { readDeviceGoal } from "@/lib/goal/device";
import { screenOf } from "@/lib/logging/screen";
import { visitSource } from "@/lib/logging/source";
import { logEvent } from "@/lib/logging/track";
import type { ScanContext } from "@/lib/logging/types";
import {
  firstRunElapsedMs,
  isOnboardingCompletedLocally,
} from "@/lib/onboarding/storage";

/*
 * 방문(세션) 하나의 기록. 세션이 끝난 것은 끝난 순간에 알 수 없어(앱이 닫혀 있다), 다음에 앱을 쓸 때 세션 ID가
 * 바뀐 것을 보고 지난 방문의 `session_end`를 그때의 세션 ID · 시각으로 보낸다. 다시 오지 않으면 보내지 못한다
 */
const VISIT_KEY = "nuti_visit";

type Visit = {
  sessionId: string;
  startedAt: number;
  /** 마지막으로 화면을 옮기거나, 가리거나, 돌아오거나, 스캔한 시각 */
  lastAt: number;
  screen?: string;
  /** 이 기기의 첫 방문인지 */
  first: boolean;
  scans: number;
  /** 아래 둘은 방문이 바뀌어도 이어 간다 */
  lastScanAt?: number;
  /** 이 기기의 첫 결과 시각. 두 번째 스캔을 했거나 전부터 쓰던 기기면 `done` */
  firstResult?: number | "done";
};

// 저장이 막힌 브라우저는 이 탭에 있는 동안만 기억한다
let memory: Visit | null = null;

function read(): Visit | null {
  try {
    const raw = localStorage.getItem(VISIT_KEY);
    if (!raw) return memory;
    const visit = JSON.parse(raw) as Visit | null;
    // 값이 깨졌으면 없는 것으로 본다. 그대로 쓰면 시각을 만들다 난 예외가 앱 전체 오류 화면이 된다
    return Number.isFinite(visit?.lastAt) ? visit : null;
  } catch {
    return memory;
  }
}

function save(visit: Visit) {
  memory = visit;
  try {
    localStorage.setItem(VISIT_KEY, JSON.stringify(visit));
  } catch {
    // 위 memory 설명 참고
  }
}

/** 계정 삭제 뒤 이 기기를 처음 방문 상태로 돌릴 때 부른다(ACCT_008) */
export function forgetVisit() {
  memory = null;
  try {
    localStorage.removeItem(VISIT_KEY);
  } catch {
    // 위 memory 설명 참고
  }
}

const HOUR_MS = 60 * 60 * 1000;
/** 한국 시간으로 며칠째인지. 날짜 경계는 한국 시간 자정이다(LOG_001) */
const kstDay = (at: number) => Math.floor((at + 9 * HOUR_MS) / (24 * HOUR_MS));
const kstHour = (at: number) => new Date(at + 9 * HOUR_MS).getUTCHours();

function endVisit(visit: Visit) {
  const at = { sessionId: visit.sessionId, occurredAt: new Date(visit.lastAt) };
  logEvent("session_end", {
    screen: visit.screen,
    props: {
      last_screen: visit.screen,
      duration_ms: Math.max(0, visit.lastAt - visit.startedAt),
    },
    ...at,
  });
  if (visit.first)
    logEvent("session_scan_count", { props: { count: visit.scans }, ...at });
}

/**
 * 앱을 쓰고 있다고 알린다(화면을 옮김 · 돌아옴 · 스캔). 세션이 바뀌었으면 지난 방문을 끝내고 새 방문을 연다.
 * 쿠키가 막혀 세션을 알 수 없으면 null
 */
export function trackVisit(pathname?: string): Visit | null {
  const sessionId = touchSessionId();
  if (readCookie(IDENTITY_COOKIES.sessionId) !== sessionId) return null;

  const now = Date.now();
  const last = read();
  const screen = (pathname && screenOf(pathname)) || undefined;
  if (last?.sessionId === sessionId) {
    const visit = { ...last, lastAt: now, screen: screen ?? last.screen };
    save(visit);
    return visit;
  }

  // 방문 기록이 생기기 전부터 쓰던 기기는 목표나 온보딩 완료 기록이 있다. 첫 방문으로 세지 않는다
  const known =
    last !== null ||
    readDeviceGoal() !== null ||
    isOnboardingCompletedLocally();
  const visit: Visit = {
    sessionId,
    startedAt: now,
    lastAt: now,
    screen,
    first: !known,
    scans: 0,
    lastScanAt: last?.lastScanAt,
    firstResult: last ? last.firstResult : known ? "done" : undefined,
  };
  // 이벤트보다 먼저 저장해 다른 탭이 같은 방문을 또 세지 않게 한다
  save(visit);
  if (last) {
    endVisit(last);
    logEvent("app_return_open", {
      screen,
      props: {
        days_since_last: Math.max(0, kstDay(now) - kstDay(last.lastAt)),
        hour_of_day: kstHour(now),
      },
    });
  } else if (!known)
    logEvent("first_visit", { screen, props: { source: visitSource() } });
  return visit;
}

/** 화면이 가려졌다. 이미 끝난 세션이면 새로 열지 않는다(다음에 쓸 때 연다) */
export function leaveVisit() {
  const visit = read();
  if (visit && readCookie(IDENTITY_COOKIES.sessionId) === visit.sessionId)
    trackVisit();
}

const REPEAT_MS = 60 * 1000;
const JUST_STARTED_MS = 10 * 60 * 1000;

/**
 * 스캔한 곳 추정(LOG_005). 신호가 둘 이상이고 모두 같은 쪽일 때만 답한다. 시간대는 매장이 여는 10~21시면 매장,
 * 아니면 집으로 본다
 */
export function scanContext(at: number, lastScanAt?: number): ScanContext {
  const hour = kstHour(at);
  const signals: ScanContext[] = [hour >= 10 && hour < 22 ? "store" : "home"];
  if (lastScanAt !== undefined && at - lastScanAt <= REPEAT_MS)
    signals.push("store");
  const sinceFirstRun = firstRunElapsedMs();
  if (sinceFirstRun !== undefined && sinceFirstRun <= JUST_STARTED_MS)
    signals.push("home");
  return signals.length > 1 && signals.every((signal) => signal === signals[0])
    ? signals[0]
    : "unknown";
}

/**
 * 스캔 하나를 세고 `scan_context`, 첫 결과 뒤 60초 안 두 번째 스캔이면 `aha_second_scan`을 보낸다.
 * 이 방문에서 몇 번째 스캔인지(1부터) 돌려준다
 */
export function countScan(found: boolean): number {
  const visit = trackVisit();
  const now = Date.now();
  logEvent("scan_context", {
    screen: "3-1",
    props: { context: scanContext(now, visit?.lastScanAt) },
  });
  if (!visit) return 1;

  let { firstResult } = visit;
  if (typeof firstResult === "number") {
    if (now - firstResult <= REPEAT_MS)
      logEvent("aha_second_scan", { screen: "3-1" });
    firstResult = "done";
  } else if (firstResult === undefined && found) firstResult = now;

  const scans = visit.scans + 1;
  save({ ...visit, scans, lastScanAt: now, firstResult });
  return scans;
}
