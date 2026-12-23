/**
 * 화면이 보인 시간(ms)의 합을 센다. 가려지거나(다른 탭 · 앱) 떠날 때마다 그때까지의 합을 `report`로 알리고, 돌아오면
 * 이어서 더한다(LOG_002 `result_view` — 서버는 한 번 연 화면에서 가장 큰 값만 쓴다). 돌려준 함수를 부르면 마지막으로
 * 알리고 멈춘다. 가려진 채 열려 한 번도 보이지 않았으면 알리지 않는다
 */
export function watchDwell(report: (dwellMs: number) => void): () => void {
  let total = 0;
  let since: number | null = null;

  const resume = () => {
    if (since === null && document.visibilityState === "visible")
      since = performance.now();
  };
  const pause = () => {
    if (since === null) return;
    total += performance.now() - since;
    since = null;
    report(Math.round(total));
  };
  const onVisibilityChange = () =>
    document.visibilityState === "visible" ? resume() : pause();

  resume();
  document.addEventListener("visibilitychange", onVisibilityChange);
  // 페이지를 떠날 때 visibilitychange가 오지 않는 브라우저가 있어 같이 듣는다. 뒤로 와서 되살아난 페이지는 pageshow로 잇는다
  window.addEventListener("pagehide", pause);
  window.addEventListener("pageshow", resume);
  return () => {
    document.removeEventListener("visibilitychange", onVisibilityChange);
    window.removeEventListener("pagehide", pause);
    window.removeEventListener("pageshow", resume);
    pause();
  };
}
