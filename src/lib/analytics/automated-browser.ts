/**
 * 프로그램이 조작하는 브라우저인가(Playwright · Selenium 같은 자동 점검 도구). 표준 표시 `navigator.webdriver`만 본다 —
 * 사람이 쓰는 브라우저에서는 false다. 우리 점검이 이용 통계와 인기 검색어에 섞이지 않게, GA와 자체 로그를 보내지
 * 않는 데만 쓴다. 화면 동작은 이 값으로 바꾸지 않는다. PostHog는 라이브러리가 같은 표시를 보고 스스로 버린다
 */
export function isAutomatedBrowser(): boolean {
  return typeof navigator !== "undefined" && navigator.webdriver === true;
}
