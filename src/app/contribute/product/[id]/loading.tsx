import { ProductLoading } from "@/app/product/[id]/product-loading";

/*
 * 3-6 점수가 없는 제품을 서버에서 받는 동안. 3-2와 같은 위 줄 · 배치라 3-2 뼈대를 쓴다.
 * 뼈대가 있으면 이 화면의 `generateMetadata`(상세 조회 — 조회수가 남는다)가 미리 불러오기에서도 실행된다. 이 화면으로
 * 가는 링크를 만들면 미리 불러오기를 끈다(`ProductLink`, API 플랜 12-25)
 */
export default function Loading() {
  return <ProductLoading />;
}
