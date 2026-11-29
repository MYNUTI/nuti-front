import "server-only";
import { serverApi } from "@/lib/api/server";
import { fetchHome } from "@/lib/home/api";
import type { Home } from "@/lib/home/types";

/**
 * 2-1 홈 서버 렌더용. 첫 방문 · 사용 중은 마지막 띠 자리만 다른 보조 정보라, 실패하면 홈 전체를 깨뜨리지 않고
 * null(첫 방문 구성)로 그린다.
 * 렌더 전 토큰 갱신은 proxy가 상세(`/product/:id`)에서만 해서, 액세스 토큰이 만료된 로그인 사용자는 익명 기준 수를 받아
 * 첫 방문 배치를 볼 수 있다(띠 자리만 달라 감수)
 */
export function getHome(): Promise<Home | null> {
  return fetchHome(serverApi).catch(() => null);
}
