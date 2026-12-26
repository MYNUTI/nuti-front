import { deleteCookie, readCookie, writeCookie } from "@/lib/api/identity";
import type { OAuthProvider } from "@/lib/auth/oauth";
import type { SignedIn, SignupProfile } from "@/lib/auth/types";

/*
 * 로그인 · 가입이 여러 화면(콜백 → 5-6 → 5-6c → 5-6b)에 걸쳐 이어지는 동안 넘길 값. 가입 토큰은 비밀이라 주소에 싣지
 * 않고 이 탭의 세션 저장소에만 둔다(탭을 닫으면 사라진다). 저장소를 못 쓰면(사이트 데이터 차단) 이 탭의 메모리에 둔다
 */

const LOGIN_COOKIE = "nuti_login";
const LOGIN_ENTRY_COOKIE = "nuti_login_entry";
// 소셜 인가 화면에 머무는 시간까지 고려한 여유
const LOGIN_INTENT_SECONDS = 10 * 60;
const SIGNUP_KEY = "nuti_signup";
const SIGNED_IN_KEY = "nuti_signed_in";
// 가입 토큰 유효 시간(서버 30분). 지나면 다시 로그인한다
const SIGNUP_TOKEN_MS = 30 * 60 * 1000;

const memory = new Map<string, string>();

function write(key: string, value: unknown) {
  const raw = JSON.stringify(value);
  try {
    sessionStorage.setItem(key, raw);
  } catch {
    memory.set(key, raw);
  }
}

function read<T>(key: string): T | null {
  let raw: string | null = null;
  try {
    raw = sessionStorage.getItem(key);
  } catch {
    // 저장소를 못 쓰면 메모리 값을 본다
  }
  raw ??= memory.get(key) ?? null;
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function remove(key: string) {
  memory.delete(key);
  try {
    sessionStorage.removeItem(key);
  } catch {
    // 저장소를 못 쓰면 메모리에서만 지운다
  }
}

/*
 * 로그인 CSRF 막기: 남이 자기 인가 코드를 붙여 보낸 `/?code&state&provider` 링크로 이 기기가 그 사람 계정에 로그인되면
 * 기기 기록이 그 계정으로 옮겨진다. 인가 요청에 실은 무작위 `state`를 남겨 두고, 백엔드 콜백이 돌려준 값과 같을 때만
 * 코드를 쓴다(백엔드 #109). 백엔드 안내는 세션 저장소지만 탭마다 따로라 쿠키에 둔다 — 앱(카카오톡 · 네이버) 로그인 뒤
 * 다른 탭으로 돌아와도 통과하게(UI 남은 질문 113 (d))
 */
export function beginLogin(
  provider: OAuthProvider,
  state: string,
  entry: LoginEntry | null = null,
) {
  writeCookie(LOGIN_COOKIE, `${provider}:${state}`, LOGIN_INTENT_SECONDS);
  if (entry) writeCookie(LOGIN_ENTRY_COOKIE, entry, LOGIN_INTENT_SECONDS);
  else deleteCookie(LOGIN_ENTRY_COOKIE);
}

/** 로그인을 시작한 곳(이벤트 `login_complete`의 `entry`). 5-1 알림 띠의 「로그인」만 가른다 */
export type LoginEntry = "notification_prompt";

/** 이번 로그인을 시작한 곳. 한 번 읽으면 지운다 */
export function takeLoginEntry(): LoginEntry | null {
  const entry = readCookie(LOGIN_ENTRY_COOKIE);
  deleteCookie(LOGIN_ENTRY_COOKIE);
  return entry === "notification_prompt" ? entry : null;
}

/**
 * 이 브라우저에서 10분 안에 같은 소셜 · 같은 `state`로 시작한 로그인이면 true. 표식은 한 번만 쓰고, 취소 · 실패로
 * 돌아와도 지운다
 */
export function takeLoginIntent(
  provider: OAuthProvider | null,
  state: string | null,
): boolean {
  const started = readCookie(LOGIN_COOKIE);
  deleteCookie(LOGIN_COOKIE);
  return !!provider && !!state && started === `${provider}:${state}`;
}

/** 처음 로그인한 계정의 가입 진행(5-6 가입 동의가 읽는다) */
export type PendingSignup = {
  provider: OAuthProvider;
  signupToken: string;
  profile: SignupProfile;
  /** 받은 시각(ms). 가입 토큰 만료를 셈한다 */
  receivedAt: number;
  /** 로그인을 시작한 곳. 가입을 마칠 때 이벤트에 싣는다 */
  entry?: LoginEntry | null;
};

export function savePendingSignup(signup: PendingSignup) {
  write(SIGNUP_KEY, signup);
}

/** 가입 토큰이 아직 쓸 수 있으면 그 진행, 없거나 만료됐으면 null */
export function readPendingSignup(now = Date.now()): PendingSignup | null {
  const signup = read<PendingSignup>(SIGNUP_KEY);
  if (!signup) return null;
  // 같은 가입 토큰을 다시 보내면 서버가 그 계정으로 로그인시켜 줘 쓸 수 없게 된 토큰은 바로 지운다
  if (now - signup.receivedAt >= SIGNUP_TOKEN_MS) {
    remove(SIGNUP_KEY);
    return null;
  }
  return signup;
}

export function clearPendingSignup() {
  remove(SIGNUP_KEY);
}

/**
 * 로그인 · 가입을 마친 결과(5-6b 연결 완료가 읽는다). 가입이면 5-6에서 고른 동의 중 5-6c가 쓰는 것도 둔다
 * (주소로 넘기면 5-6을 건너뛰고 5-6c를 열 수 있어서 — UI 플랜 2026-11-25 결정)
 */
export type SignedInResult = SignedIn & {
  provider: OAuthProvider;
  signup?: {
    /** 몸 정보 동의(5-6c 「다음」 → 5-7 내 몸에 맞추기) */
    body: boolean;
    /** 광고성 정보 수신 동의 알림을 아직 띄우지 않음(5-6c가 한 번 띄우고 끈다) */
    adsNotice: boolean;
  };
};

export function saveSignedIn(result: SignedInResult) {
  write(SIGNED_IN_KEY, result);
}

export function readSignedIn(): SignedInResult | null {
  return read<SignedInResult>(SIGNED_IN_KEY);
}

/** 로그아웃 · 탈퇴 때. 이 탭에 남은 이전 계정의 이메일 · 닉네임을 지운다 */
export function clearSignedIn() {
  remove(SIGNED_IN_KEY);
}

/** 광고성 정보 동의 알림을 띄웠다. 5-6b에서 뒤로 와도 다시 띄우지 않는다(UI 남은 질문 63) */
export function markAdsNoticeShown() {
  const result = readSignedIn();
  if (result?.signup)
    saveSignedIn({ ...result, signup: { ...result.signup, adsNotice: false } });
}

let snapshot: { raw: string | null; value: SignedInResult | null } = {
  raw: null,
  value: null,
};

/**
 * `useSyncExternalStore`용. 같은 저장 값이면 같은 객체를 돌려줘 다시 그리기가 멈추지 않게 한다
 */
export function signedInSnapshot(): SignedInResult | null {
  let raw: string | null = null;
  try {
    raw = sessionStorage.getItem(SIGNED_IN_KEY);
  } catch {
    // 저장소를 못 쓰면 메모리 값을 본다
  }
  raw ??= memory.get(SIGNED_IN_KEY) ?? null;
  if (raw !== snapshot.raw) snapshot = { raw, value: read(SIGNED_IN_KEY) };
  return snapshot.value;
}
