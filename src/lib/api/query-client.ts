import { MutationCache, QueryClient } from "@tanstack/react-query";
import { ApiError, isRejectedByServer, isRetryable } from "@/lib/api/errors";

declare module "@tanstack/react-query" {
  interface Register {
    mutationMeta: {
      /**
       * false면 실패를 공통 알림 띠로 알리지 않는다. 화면이 실패를 따로 보이거나(분석 요청 · 제보 시트),
       * 알리지 않기로 한 실패(계정 목표 저장, ACCT_002)에 쓴다
       */
      notifyError?: boolean;
    };
  }
}

export type MutationErrorListener = (message: string, error: unknown) => void;

/** 응답이 없거나 서버 오류일 때의 공통 문장(【최종】 공통 메모 `9306:27758`) */
export const CONNECTION_FAILED_MESSAGE =
  "인터넷 연결을 확인하고 다시 시도해 주세요.";

/**
 * 공통 알림 띠로 알릴 실패인지 · 그 문장. 서버가 거절했으면(4xx) 다시 해도 같아 서버 문구(화면용)를, 응답이 없거나
 * 서버 오류(5xx)면 연결 문장을 보인다. 401은 세션이 끝난 것이라 세션 만료 알림(「다시 로그인해 주세요」)이 맡고,
 * 사용자가 취소한 요청은 실패가 아니라 알리지 않는다
 */
export function mutationNotice(error: unknown): string | null {
  if (error instanceof ApiError) {
    if (error.status === 401 || error.code === "CANCELED") return null;
    if (isRejectedByServer(error)) return error.message;
  }
  return CONNECTION_FAILED_MESSAGE;
}

let mutationErrorListener: MutationErrorListener | null = null;

/**
 * 변경 실패를 한곳에서 받는다. 공통 알림 띠(`components/common/common-notice.tsx`)가 등록한다. 브라우저의
 * QueryClient는 하나(`getQueryClient`)라 리스너도 하나만 둔다. 해제 함수를 돌려준다.
 */
export function setMutationErrorListener(listener: MutationErrorListener) {
  mutationErrorListener = listener;
  return () => {
    if (mutationErrorListener === listener) mutationErrorListener = null;
  };
}

export function createQueryClient() {
  return new QueryClient({
    mutationCache: new MutationCache({
      onError: (error, _variables, _result, mutation) => {
        if (mutation.meta?.notifyError === false) return;
        const message = mutationNotice(error);
        if (message) mutationErrorListener?.(message, error);
      },
    }),
    defaultOptions: {
      queries: {
        // 4xx는 다시 보내도 같고, 배포 서버는 조회에도 조회수 같은 부수 효과가 있어 한 번만 다시 보낸다
        retry: (failureCount, error) => failureCount < 1 && isRetryable(error),
        // 포커스마다 다시 조회하면 상세 외 조회도 부수 효과가 반복된다. 최신화가 필요한 조회는 쿼리별로 켠다
        refetchOnWindowFocus: false,
        // 재연결 때도 같은 이유로 끈다. 끊긴 사이 실패한 조회만 `OfflineBanner`가 다시 부른다
        refetchOnReconnect: false,
      },
      // 변경은 서버에서 반영됐는데 응답만 못 받았을 수 있어 자동으로 다시 보내지 않는다
      mutations: { retry: false },
    },
  });
}

let browserQueryClient: QueryClient | undefined;

/** 서버 렌더는 요청끼리 캐시가 섞이지 않게 매번 새로 만들고, 브라우저는 하나를 계속 쓴다(Next 16 `tanstack-query.md`) */
export function getQueryClient() {
  if (typeof window === "undefined") return createQueryClient();
  return (browserQueryClient ??= createQueryClient());
}
