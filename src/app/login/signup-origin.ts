/*
 * 5-7 내 몸에 맞추기(로그인 전) 「가입하고 맞추기」로 시작한 가입인지(기능명세 ACCT_010 「돌아갈 곳 값으로 정함」). 소셜 화면을
 * 거쳐 오면 주소 값이 사라져 이 탭의 `sessionStorage`에 둔다. 5-6b는 이 값이 있고 몸 정보를 넣지 않았으면(동의 안 켬 ·
 * 나중에 할게요) 주 버튼을 「내 몸에 맞추기」로 한다. 몸 정보를 저장했거나 5-6b를 그리면 지운다.
 * 누르고 로그인을 그만두면 남으므로 30분 뒤에는 버린다(로그인 표식 10분 · 바코드 고르기 30분과 같은 관례).
 * 저장이 막힌 브라우저나 앱 로그인 뒤 다른 탭으로 돌아온 경우는 표시가 없어 기본 5-6b를 보인다
 */
const KEY = "nuti_signup_from_body";
const TTL_MS = 30 * 60 * 1000;

export function rememberSignupFromBody() {
  try {
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch {
    // 위 설명 참고
  }
}

export function isSignupFromBody(now = Date.now()): boolean {
  try {
    const at = Number(sessionStorage.getItem(KEY));
    return at > 0 && now - at < TTL_MS;
  } catch {
    return false;
  }
}

export function forgetSignupFromBody() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // 위 설명 참고
  }
}
