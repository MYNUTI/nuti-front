import { saveDeviceGoal } from "@/lib/goal/device";
import { isGoal } from "@/lib/goal/device-cookie";
import type { Goal } from "@/lib/goal/types";

/*
 * 앱 안 브라우저의 「다른 브라우저로 열기」(기능명세 SCAN_005 12-14). 고른 목표와 갈 곳은 「?」가 아니라 「#」 뒤에만 싣는다 —
 * 「#」 뒤는 서버 요청에 실리지 않아 「건강 목표는 동의 없이 서버로 보내지 않는다」(ONB_004)에 맞는다.
 * 새 브라우저는 첫 화면 전에 목표를 기기에 저장하고 주소에서 「#」 뒤를 지운 뒤 0-3을 연다(0-4 · 1-5를 다시 거치지 않는다).
 * 앱이 「#」 뒤를 버리고 넘기면 목표 없이 처음 방문처럼 시작한다(안드로이드 크롬 intent 주소도 「#」 뒤를 싣지 못한다)
 */

/** 바깥 브라우저로 넘길 3-1 스캔 주소 */
export function scanHandoffUrl(origin: string, goal: Goal | null): string {
  return handoffUrl(origin, "/scan", "scan", goal);
}

/**
 * 바깥 브라우저로 넘길 3-7 영양성분표 찍기 주소(기능명세 CTRB_003 12-14). 찍던 제품(바코드 · 제품 · 3-6의 이름 · 브랜드)은
 * 「?」에 둔다 — 명세는 「#」 뒤에 싣자고 하지만, 안드로이드의 카카오톡 외 앱 안 브라우저가 쓰는 크롬 intent 주소는 「#」 뒤를
 * 버려 제품이 사라진다. 「#」에 싣는 이유(목표는 서버로 보내지 않는다, ONB_004)는 목표에만 해당하고 제품 값은 민감하지 않아
 * 원래처럼 「?」에 둔다(2026-12-20 리뷰 · 사용자 결정, UI 플랜 결정 기록)
 */
export function labelHandoffUrl(
  origin: string,
  goal: Goal | null,
  product: URLSearchParams,
): string {
  return handoffUrl(origin, "/contribute/label", "label", goal, product);
}

function handoffUrl(
  origin: string,
  path: string,
  next: string,
  goal: Goal | null,
  extra?: URLSearchParams,
): string {
  const hash = new URLSearchParams({ next });
  if (goal) hash.set("goal", goal);
  const search = extra?.toString();
  return `${origin}${path}${search ? `?${search}` : ""}#${hash}`;
}

/** 넘겨받은 주소의 「#」 뒤에서 목표를 읽는다. 없거나 모르는 값이면 null */
export function readHandoffGoal(hash: string): Goal | null {
  const goal = new URLSearchParams(hash.replace(/^#/, "")).get("goal");
  return isGoal(goal) ? goal : null;
}

/**
 * 넘겨받은 주소를 처리한다. 「#」 뒤에 목표가 있으면 기기에 저장하고(모르는 값은 저장하지 않는다), 「#」만 지운 주소를
 * 돌려준다(쓰는 쪽이 `history.replaceState`로 바꿔 도착한 브라우저의 방문 기록에 목표가 든 주소를 남기지 않는다).
 * 「#」 뒤의 다른 값은 쓰지 않는다. 「#」이 없으면 null
 */
export function consumeHandoff(location: {
  hash: string;
  pathname: string;
  search: string;
}): string | null {
  if (!location.hash) return null;
  const goal = readHandoffGoal(location.hash);
  if (goal) saveDeviceGoal(goal);
  return location.pathname + location.search;
}
