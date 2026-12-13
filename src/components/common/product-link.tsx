import Link from "next/link";

import { ProductLinkPending } from "@/components/common/product-link-pending";

/**
 * 제품 상세(`/product/{id}`, 3-2)로 가는 링크. 미리 불러오기(prefetch)를 늘 끈다. 화면에 보이는 링크마다 미리 불러오기가
 * 오면 3-2의 `generateMetadata`가 그때도 상세 API를 불러 조회수 · 최근 본 기록 · 분석 요청 자동 등록이 남는다.
 * Next는 미리 불러오기 헤더를 렌더 · proxy에서 지워 서버에서는 거를 수 없다(API 플랜 12-19).
 * 그 대신 누르면 서버 응답을 기다리는 동안 3-2 뼈대를 바로 덮어 보여 준다(`ProductLinkPending`).
 * 제품 상세로 가는 새 링크는 이 부품을 쓴다. 3-4 더 맞는 제품 · 3-7 성분표 찍기처럼 `generateMetadata`가 없는 화면은
 * 일반 `Link`로 둔다(미리 불러와도 API가 나가지 않고 그 화면의 뼈대가 바로 뜬다)
 */
export function ProductLink({
  children,
  ...props
}: Omit<React.ComponentProps<typeof Link>, "prefetch">) {
  return (
    <Link {...props} prefetch={false}>
      {children}
      <ProductLinkPending />
    </Link>
  );
}
