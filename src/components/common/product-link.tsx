import Link from "next/link";

/**
 * 제품 페이지(`/product/...`)로 가는 링크. 미리 불러오기(prefetch)를 늘 끈다. 화면에 보이는 링크마다 미리 불러오기가
 * 오면 3-2의 `generateMetadata`가 그때도 상세 API를 불러 조회수 · 최근 본 기록 · 분석 요청 자동 등록이 남는다.
 * Next는 미리 불러오기 헤더를 렌더 · proxy에서 지워 서버에서는 거를 수 없다(API 플랜 12-19). 대신 누른 뒤 첫 반응이
 * 서버 응답 한 번만큼 늦다. 제품 페이지로 가는 새 링크는 이 부품을 쓴다
 */
export function ProductLink(
  props: Omit<React.ComponentProps<typeof Link>, "prefetch">,
) {
  return <Link {...props} prefetch={false} />;
}
