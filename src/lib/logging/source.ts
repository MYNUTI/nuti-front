/**
 * 앱에 들어온 곳(이벤트 `source`). 광고 · 링크 표시(`utm_source`)가 먼저고, 없으면 바로 전 다른 사이트의 도메인만 쓴다.
 * 둘 다 없으면(주소 직접 입력 · 홈 화면 아이콘) `direct`
 */
export function visitSource(): string {
  const utm = new URLSearchParams(window.location.search).get("utm_source");
  // 서버는 속성이 4KB를 넘으면 통째로 버린다
  if (utm) return utm.slice(0, 100);
  try {
    const { hostname } = new URL(document.referrer);
    if (hostname && hostname !== window.location.hostname) return hostname;
  } catch {
    // 바로 전 주소가 없으면 빈 문자열이라 여기로 온다
  }
  return "direct";
}
