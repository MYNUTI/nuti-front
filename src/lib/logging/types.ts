import type { Goal } from "@/lib/goal/types";
import type { LoginEntry } from "@/lib/auth/progress";
import type { LoginProvider } from "@/lib/auth/types";
import type { OptionalConsentItemCode } from "@/lib/consent/types";
import type { ReportType } from "@/lib/contribution/types";
import type { BarcodeScan, GradeLetter } from "@/lib/product/types";
import type { ScanSource } from "@/lib/scan/types";
import type {
  IngredientChip,
  NutrientFilter,
  Seller,
} from "@/lib/ranking/types";
import type { SearchSort } from "@/lib/search/types";

/**
 * 로깅 API의 요청 DTO(서버 필드 그대로)와 화면 입력. 응답은 이벤트 묶음 말고 모두 본문 없는 200이다.
 * 기준: 배포 Swagger(2026-11-21)와 백엔드 `main` `1ddb9b4`의 `logging/dto/*LogRequest`, `EventBatchRequest`·
 * `EventNames`. 허용값이 정해진 필드는 서버가 검사해 다르면 400이다. v3에서 노출(`/logging/impression`)과
 * 온보딩 단계(`/logging/onboarding-step`)는 없어졌다
 */

export type ScanEventResult =
  "SCAN_FAIL" | "NOT_IN_DATA" | "CHECKSUM_FAIL" | "PERMISSION_DENIED";

// ── DTO ──────────────────────────────────────────────────────────────────────

/** `POST /logging/view`·`/logging/cta` */
export type ProductLogDto = { productId: number };

/** `POST /logging/search` */
export type SearchLogDto = { keyword: string; resultCount: number };

/** `POST /logging/filter` */
export type FilterLogDto = {
  /** 서버 주석의 예: category·brand·sort·grade_sort */
  filterType: string;
  filterValue?: string;
};

/** `POST /logging/scan-event` */
export type ScanEventLogDto = {
  result: ScanEventResult;
  /** NOT_IN_DATA·CHECKSUM_FAIL일 때만 남는다 */
  barcode?: string;
  /** 20자까지 남는다 */
  surface?: string;
};

/**
 * 앱 이벤트 이름(v3 이벤트 목록 63개, 백엔드 `origin/main` `EventNames.KNOWN`). 목록에 없는 이름은 서버가 오류 없이 버린다.
 * 이름마다 붙일 속성·기록 시점의 정본은 v3 기능명세 LOG_002다
 */
export type AppEventName =
  // 첫 방문 · 온보딩
  | "first_visit"
  | "app_return_open"
  | "splash_shown"
  | "onboarding_start"
  | "onboarding_step"
  | "goal_set"
  | "onboarding_complete"
  | "onboarding_abandon"
  | "permission_denied"
  | "onboarding_fallback"
  // 스캔
  | "scan_path"
  | "scan_complete"
  | "aha_second_scan"
  | "session_scan_count"
  | "scan_context"
  | "barcode_candidate_answer"
  | "barcode_multi_pick"
  | "scan_recognize_fail"
  | "scan_not_found"
  | "scan_checksum_fail"
  // 결과
  | "result_view"
  | "goal_preview_tap"
  | "grade_criteria_view"
  | "result_share"
  | "purchase_link_tap"
  // 검색 · 랭킹
  | "search_use"
  | "search_autocomplete_tap"
  | "search_result_tap"
  | "search_zero_result"
  | "zero_result_next_action"
  | "ranking_view"
  | "filter"
  // 비교 · 대안
  | "compare_add"
  | "compare_bar_view"
  | "compare_view"
  | "compare_tray_expired"
  | "alternative_tap"
  // 저장 · 기록
  | "product_save"
  | "saved_list_view"
  | "saved_product_tap"
  | "history_view"
  | "summary_view"
  // PWA
  | "pwa_prompt_view"
  | "pwa_prompt_action"
  // 기여
  | "contribute_submit"
  | "contribute_complete"
  | "contribute_abandon"
  | "contribution_list_view"
  | "report_submit"
  // 계정 · 동의
  | "login_complete"
  | "signup_consent"
  | "record_merge"
  | "consent_change"
  | "logout"
  | "account_delete"
  | "device_id_copy"
  // 알림(백엔드 `1ddb9b4` 뒤에 `notification_open`이 `analysis_notification_open`으로 바뀌고 둘이 더해졌다)
  | "analysis_notification_open"
  | "notification_menu_tap"
  | "notification_login_tap"
  // 몸 정보
  | "body_profile_consent"
  | "body_profile_set"
  | "body_profile_clear"
  // 세션
  | "session_end";

/** 스캔한 곳 추정. 매장 · 집 · 알 수 없음(LOG_005) */
export type ScanContext = "store" | "home" | "unknown";

/** 2-4b에서 고른 행동. correct는 바꿔 찾을 말, contribute는 요청 · 영양성분표 찍기, category는 같은 종류의 비슷한 제품, scan은 바코드 찍기 */
export type ZeroResultAction =
  "correct" | "contribute" | "category" | "scan" | "exit";

/** 순위를 열기 바로 전에 본 화면. result는 제품 결과, direct는 앱 안에서 온 것이 아닐 때(주소 · 다른 사이트 · 새로 고침) */
export type RankingEntry =
  | "home"
  | "search"
  | "result"
  | "ranking"
  | "compare"
  | "history"
  | "my"
  | "other"
  | "direct";

/**
 * 이벤트별 속성(기능명세 LOG_002). 서버는 `props`를 검사하지 않고 그대로 저장해, 이름이 틀려도 오류가 나지 않는다.
 * 추천순 · 인기순 계산이 `product_id` · `removed` · `view_id` · `dwell_ms`를 이 이름으로 읽는다(백엔드
 * `SortSnapshotService`). 명세에 없는 값의 뜻은 API 플랜 결정 기록(2026-12-23 LOG_002)에 있다
 */
export type AppEventProps = {
  /** from_screen은 목표를 고른 화면 코드. 목표 값은 우리 서버에만 남기고 GA · PostHog에는 보내지 않는다(LOG_001) */
  goal_set: { goal: Goal; from_screen: string };
  /** source는 `visitSource` */
  first_visit: { source: string };
  /** 한국 시간 기준. 같은 날 다시 왔으면 days_since_last는 0 */
  app_return_open: { days_since_last: number; hour_of_day: number };
  /** 다음에 앱을 쓸 때 지난 방문의 세션 ID · 시각으로 보낸다. duration_ms는 마지막으로 쓴 때까지 */
  session_end: { last_screen?: string; duration_ms: number };
  /** 이 기기의 첫 방문이 끝났을 때만 */
  session_scan_count: { count: number };
  scan_context: { context: ScanContext };
  /** source는 `visitSource` */
  onboarding_start: { source: string };
  /** 본 가이드 장 */
  onboarding_step: { screen: "2-1g-1" | "2-1g-2" };
  /** elapsed_ms는 0-4가 처음 뜬 때부터. 0-4를 거치지 않았으면 뺀다 */
  onboarding_abandon: { last_screen: string; elapsed_ms?: number };
  /** 이 기기의 첫 스캔이 실패했을 때만 */
  onboarding_fallback: { type: "not_found" | "recognize_fail" };
  search_zero_result: { query: string };
  zero_result_next_action: { action: ZeroResultAction };
  /** restored는 홈 안내 줄로 다시 연 것(true), 7일이 지나 지운 것(false) */
  compare_tray_expired: { n_products: number; restored: boolean };
  pwa_prompt_view: { platform: "android" | "ios" | "samsung" };
  /** add 추가하기 · later 나중에 · ok 알겠어요 · dismiss 바깥 눌러 닫기 · install_cancel 설치 창에서 취소 */
  pwa_prompt_action: {
    action: "add" | "later" | "ok" | "dismiss" | "install_cancel";
  };
  /** 0-4가 처음 뜬 때부터. 0-4를 거치지 않았으면 뺀다 */
  onboarding_complete: { total_elapsed_ms?: number };
  /** 카메라를 켜는 창에서 거부했을 때만(이미 꺼진 채 들어온 것은 뺀다). primed는 바로 앞에 0-3 권한 안내를 봤는지 */
  permission_denied: { type: "camera"; primed: boolean };
  /** 체크 숫자가 맞는 바코드를 받은 방법 */
  scan_path: { path: ScanSource };
  /** seq는 세션 안 몇 번째 스캔(1부터), category는 중분류 코드(제품 하나일 때만), found는 우리 데이터에 제품이 있는지 */
  scan_complete: {
    seq: number;
    category?: string;
    found: boolean;
    db_type: BarcodeScan["outcome"];
  };
  scan_not_found: { barcode: string; db_type: BarcodeScan["outcome"] };
  /** input은 틀린 바코드 번호(GTIN-14) */
  scan_checksum_fail: { input: string };
  /** 20초 못 읽어 시트를 띄울 때. attempt_n은 3-1을 연 뒤 몇 번째 시트인지 */
  scan_recognize_fail: { attempt_n: number };
  barcode_candidate_answer: { answer: "yes" | "no" | "close" };
  /** picked_rank는 1부터. 「목록에 없어요」면 not_listed */
  barcode_multi_pick: { picked_rank: number } | { not_listed: true };
  /** 이름 요청만 있다(사진은 기여 API가 생기면) */
  contribute_submit: { type: "name" };
  /** 상태별 줄 수 */
  contribution_list_view: {
    analyzing: number;
    checking: number;
    done: number;
    rejected: number;
    failed: number;
  };
  report_submit: { reasons: ReportType[] };
  /** entry는 5-1 알림 띠의 「로그인」에서 시작했을 때만 */
  login_complete: {
    provider: LoginProvider;
    new_user: boolean;
    entry?: LoginEntry;
  };
  signup_consent: { marketing: boolean; body_profile: boolean };
  /** 옮긴 기록이 있을 때만. merged는 이미 있던 계정에 합쳤는지(처음 가입이면 false) */
  record_merge: {
    saved_products: number;
    goals: number;
    history: number;
    analysis_requests: number;
    reports: number;
    merged: boolean;
  };
  consent_change: { item: OptionalConsentItemCode; agreed: boolean };
  account_delete: { success: boolean };
  notification_menu_tap: { logged_in: boolean };
  /** 동의문 판은 서버가 알려 줄 때만 */
  body_profile_consent: { document_version?: string };
  /** 「○○로 보기」로 미리 보기를 켤 때만(내 목표로 돌아올 때는 보내지 않음). 목표 값은 goal_set처럼 우리 서버에만 남긴다 */
  // from_goal은 보이던 기준이다. 목표를 고른 적이 없으면 기본 기준(다이어트)이 들어간다
  goal_preview_tap: { from_goal: Goal; to_goal: Goal; grade_changed: boolean };
  /** 5-4로 가는 링크를 누른 곳. 명세의 `home`은 홈에 링크가 없어 보내지 않는다 */
  grade_criteria_view: { entry: "result" | "ranking" | "my" };
  /** 공유 창을 닫았거나 복사하지 못했으면 보내지 않는다 */
  result_share: { method: "share_sheet" | "copy" };
  /** sort_version은 서버가 목록과 함께 준 정렬 규칙 판(SRCH_010) */
  search_use: { query: string; result_count: number; sort_version: number };
  /** rank는 1부터. 맨 위 한 칸(이름이 같은 제품)도 센다 */
  search_result_tap: { rank: number; sort: SearchSort; sort_version: number };
  /** category는 중분류(칩) · 대분류 코드, 고르지 않았으면 「전체」. coverage_pct는 중분류에만 있다(점수 있는 제품 %) */
  ranking_view: {
    category: string;
    coverage_pct?: number;
    entry: RankingEntry;
  };
  /** row_count는 고른 구간의 제품 수. band는 고른 점수 구간(1 매우 높음 ~ 5 매우 낮음), 전체면 뺀다 */
  history_view: { row_count: number; band?: number };
  filter: {
    sellers: Seller[];
    brands: string[];
    nutrients: NutrientFilter[];
    ingredients: IngredientChip[];
  };
  result_view: {
    product_id: number;
    /** 한 번 연 화면은 같은 값 */
    view_id: string;
    /** 내 목표 기준. 점수를 매기지 않는 종류면 null */
    grade: GradeLetter | null;
    dwell_ms: number;
    detail_expanded: boolean;
    view_state: "full";
  };
  purchase_link_tap: {
    product_id: number;
    same_size: boolean;
    /** 화면에 가격이 보였는지 */
    price_shown: boolean;
    /** 버튼이 「쿠팡에서 찾아보기」였는지 */
    sold_out: boolean;
  };
  /** n_products는 담거나 뺀 뒤의 수 */
  compare_add: { product_id: number; n_products: number; removed: boolean };
  /** 바가 있는 화면을 열거나 바가 새로 나타날 때 한 번(랭킹은 중분류를 옮기면 다시). 떠 있는 동안 담은 수가 바뀌어도 다시 보내지 않는다 */
  compare_bar_view: { n_products: number };
  compare_view: { n_products: number };
  /** 내 목표 기준 등급. from은 보던 제품, to는 누른 제품 */
  alternative_tap: {
    from_grade: GradeLetter | null;
    to_grade: GradeLetter | null;
  };
  product_save: {
    product_id: number;
    from_screen: string;
    grade: GradeLetter | null;
    /** 중분류 코드. 목록 응답(4-1 · 4-4)에는 없어 뺀다 */
    category?: string;
    removed: boolean;
  };
};

/**
 * `POST /events`의 이벤트 하나. `sessionId`를 빼면 서버가 `X-Session-Id` 헤더 값을 쓴다. `occurredAt`이 없거나
 * 틀리면 받은 시각이 된다. `props`는 4KB까지이고 몸 정보 키(height·weight·age·gender·birthYear·dailyKcal 등)는
 * 서버가 지운다
 */
export type AppEventDto = {
  name: AppEventName;
  sessionId?: string;
  /** 화면 코드(예: 「3-2」). 50자까지 남는다 */
  screen?: string;
  occurredAt?: string;
  props?: Record<string, unknown>;
};

/** `POST /events` 요청. 한 번에 100개까지(넘으면 400) */
export type EventBatchDto = { events: AppEventDto[] };

/** `POST /events` 응답 */
export type EventBatchResultDto = { accepted: number; dropped: number };

// ── 화면 입력 ────────────────────────────────────────────────────────────────

/** 바코드는 인식된 경우(NOT_IN_DATA·CHECKSUM_FAIL)에만 서버가 남겨, 그때만 받는다 */
export type ScanEventInput =
  | {
      result: "NOT_IN_DATA" | "CHECKSUM_FAIL";
      barcode: string;
      surface?: string;
    }
  | { result: "SCAN_FAIL" | "PERMISSION_DENIED"; surface?: string };
