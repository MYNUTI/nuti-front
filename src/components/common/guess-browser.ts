export type GuideBrowser = "chrome" | "safari" | "samsung";

/**
 * 0-3x · 3-7 「카메라가 꺼져 있어요」에서 처음 골라 둘 브라우저 칩(기능명세 ONB_007 예외 줄: 사파리 · 삼성 인터넷에서 열면
 * 쓰는 브라우저의 칩이 골라져 있다). 아이폰 · 아이패드의 다른 브라우저(크롬 등 `CriOS`)는 사파리 설정을 따르지 않아 크롬
 */
export function guessGuideBrowser(userAgent: string): GuideBrowser {
  if (/SamsungBrowser/i.test(userAgent)) return "samsung";
  const apple = /iPhone|iPad|iPod|Macintosh/.test(userAgent);
  const otherOnApple = /CriOS|FxiOS|EdgiOS|OPiOS|Chrome|Chromium|Edg\//.test(
    userAgent,
  );
  if (apple && /Safari/.test(userAgent) && !otherOnApple) return "safari";
  return "chrome";
}
