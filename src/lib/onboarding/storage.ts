// v3는 첫 실행 여부와 온보딩 완료를 기기가 기억한다(기능명세 ONB_001 · ONB_004, 서버 API 없음).
// 사이트 데이터 저장을 막은 브라우저는 localStorage에 접근만 해도 SecurityError를 던진다. 완료 기록은 화면 흐름을
// 막으면 안 돼 둘 다 삼킨다. 이때는 기억하지 못해 다음 실행에 처음 실행 흐름을 다시 본다(ONB_004 「기기 저장이 막힘」)
const ONBOARDING_COMPLETED_KEY = "nuti_onboarding_completed";

/** 1-5 「이 목표로 시작」처럼 온보딩을 마친 순간 부른다 */
export function rememberOnboardingCompleted() {
  try {
    localStorage.setItem(ONBOARDING_COMPLETED_KEY, "1");
  } catch {
    // 위 주석 참고
  }
}

/**
 * 서버 렌더에는 localStorage가 없어 false다. 1-5가 완료 이벤트를 한 번만 보내는 데 쓴다. 앱 입구(`/`)의 첫 실행
 * 분기는 이 기록이 아니라 기기 목표 쿠키로 서버에서 한다(API 플랜 결정 2026-12-14)
 */
export function isOnboardingCompletedLocally(): boolean {
  try {
    if (typeof localStorage === "undefined") return false;
    return localStorage.getItem(ONBOARDING_COMPLETED_KEY) === "1";
  } catch {
    return false;
  }
}

const FIRST_RUN_AT_KEY = "nuti_first_run_at";
// 저장이 막힌 브라우저는 이번 사용 동안만 기억한다(ONB_001 「기기 저장이 막힘」)
let firstRunAtInMemory: number | null = null;

function readFirstRunAt(): number | null {
  try {
    const stored = Number(localStorage.getItem(FIRST_RUN_AT_KEY));
    if (stored > 0) return stored;
  } catch {
    // 위 주석 참고
  }
  return firstRunAtInMemory;
}

/** 0-4가 뜰 때 부른다. 처음 뜬 시각만 남긴다(ONB_001 12-17). 이번이 처음이면 true */
export function rememberFirstRun(): boolean {
  if (readFirstRunAt() !== null) return false;
  firstRunAtInMemory = Date.now();
  try {
    localStorage.setItem(FIRST_RUN_AT_KEY, String(firstRunAtInMemory));
  } catch {
    // 위 주석 참고
  }
  return true;
}

/** 첫 실행부터 지금까지(ms). 0-4를 거치지 않았거나 기기 시계가 뒤로 갔으면 undefined */
export function firstRunElapsedMs(): number | undefined {
  const startedAt = readFirstRunAt();
  if (startedAt === null) return undefined;
  const elapsed = Date.now() - startedAt;
  return elapsed >= 0 ? elapsed : undefined;
}

const FIRST_SCAN_KEY = "nuti_first_scan_done";
// 저장이 막힌 브라우저는 이번 사용 동안만 기억한다
let firstScanDoneInMemory = false;

/** 스캔이 끝나거나(결과 · 데이터에 없음) 못 읽었을 때 부른다. 이 기기의 첫 스캔이면 true */
export function takeFirstScan(): boolean {
  if (firstScanDoneInMemory) return false;
  firstScanDoneInMemory = true;
  try {
    if (localStorage.getItem(FIRST_SCAN_KEY) === "1") return false;
    localStorage.setItem(FIRST_SCAN_KEY, "1");
  } catch {
    // 위 주석 참고
  }
  return true;
}

/** 계정 삭제 뒤 이 기기를 처음 방문 상태로 돌릴 때 부른다(ACCT_008). 홈 가이드 본 기록 · 첫 실행 시각 · 첫 스캔 기록도 지운다 */
export function forgetOnboardingCompleted() {
  homeGuideSeenInMemory = false;
  firstRunAtInMemory = null;
  firstScanDoneInMemory = false;
  try {
    localStorage.removeItem(ONBOARDING_COMPLETED_KEY);
    localStorage.removeItem(HOME_GUIDE_SEEN_KEY);
    localStorage.removeItem(FIRST_RUN_AT_KEY);
    localStorage.removeItem(FIRST_SCAN_KEY);
  } catch {
    // 위 주석 참고
  }
}

const HOME_GUIDE_SEEN_KEY = "nuti_home_guide_seen";
// 저장이 막힌 브라우저는 이번 사용 동안만 기억한다(ONB_010 「기기 저장이 막힘」)
let homeGuideSeenInMemory = false;

/** 2-1g 홈 가이드를 닫았을 때(건너뛰기 · 시작하기 · 덮개 · 밝힌 자리 누름) 부른다. 다음에는 다시 띄우지 않는다(ONB_010) */
export function rememberHomeGuideSeen() {
  homeGuideSeenInMemory = true;
  try {
    localStorage.setItem(HOME_GUIDE_SEEN_KEY, "1");
  } catch {
    // 위 주석 참고
  }
}

/** 이미 본 기기면 가이드를 생략한다. 서버 렌더에는 localStorage가 없어 false다 */
export function isHomeGuideSeen(): boolean {
  if (homeGuideSeenInMemory) return true;
  try {
    if (typeof localStorage === "undefined") return false;
    return localStorage.getItem(HOME_GUIDE_SEEN_KEY) === "1";
  } catch {
    return false;
  }
}
