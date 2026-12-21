import { BackButton, CloseButton } from "@/components/common/back-button";
import { LoadingLine } from "@/components/common/loading-line";
import { LoadingState } from "@/components/common/loading-state";
import { Skeleton } from "@/components/common/skeleton";
import { TabBar } from "@/components/common/tab-bar";
import { TopBar } from "@/components/common/top-bar";
import { cn } from "@/lib/utils";

/*
 * 화면을 서버에서 받는 동안 보이는 공통 뼈대(각 화면의 `loading.tsx`). 동적 화면은 `loading.tsx`가 있어야 누르는 즉시
 * 그 화면으로 넘어가고 내용은 거기서 기다린다(없으면 서버 응답까지 이전 화면에 머문다 — Next 「Dynamic routes without
 * loading.tsx」). 화면 본문은 미리 받지 않는다. 다만 `loading.tsx`가 있으면 미리 불러오기 응답에 화면 제목이 실려
 * 그 화면의 `generateMetadata`는 미리 불러오기에서도 실행된다. 그래서 뼈대를 둔 화면의 `generateMetadata`는 데이터를
 * 남기지 않는 API만 부른다(데이터가 남으면 그 화면으로 가는 링크의 미리 불러오기를 끈다 — 3-2 · 3-6, API 플랜 12-25).
 * 위 줄 · 하단 탭은 바로 보이고, 내용 자리의 회색은 공통 「불러오는 중」 규칙(1초 미만이면 안 띄움)을 따른다.
 * 서버에서 `redirect` · `notFound`를 부르는 화면은 뼈대 안에서 흐름으로 보내져 HTTP 307 · 404 대신 화면에서 바뀐다
 * (Next `redirect` 문서). 소셜 로그인 콜백을 넘기는 루트(`/`)에는 두지 않는다
 */
export function PageLoading({
  title,
  root = false,
  nav = "back",
  fallbackHref = "/home",
  tone = "light",
  tabBar = false,
  rows = 6,
  header,
  status = "skeleton",
}: {
  title?: string;
  /** 탭 첫 화면처럼 제목을 왼쪽에 크게 */
  root?: boolean;
  /** 위 줄 버튼. 화면의 실제 버튼과 같은 모양 · 자리로 둔다(‹는 왼쪽, ✕는 오른쪽) */
  nav?: "back" | "close" | "none";
  fallbackHref?: string;
  tone?: "light" | "dark";
  tabBar?: boolean;
  rows?: number;
  /** 화면의 위 부분을 그대로 쓸 때(홈 검색칸 · 랭킹 제목 줄 · 기록 탭 등). 주면 공통 위 줄 대신 그린다 */
  header?: React.ReactNode;
  /**
   * skeleton — 목록 모양 회색 줄(1초 뒤) · line — 「불러오는 중」 한 줄(1초 뒤, 기록 · 검색 · 비교 목록의 모양) ·
   * line-small — 작은 한 줄(랭킹 · 홈 구역의 모양). 화면 안 로딩이 한 줄인 화면은 같은 모양으로 두어 뼈대 → 화면 안
   * 로딩이 이어지게 한다
   */
  status?: "skeleton" | "line" | "line-small";
}) {
  const dark = tone === "dark";
  return (
    <div
      className={cn(
        "flex min-h-dvh flex-col pt-safe",
        dark ? "bg-bg-dark" : "bg-bg-page",
        tabBar && "pb-[calc(80px+var(--safe-bottom))]",
      )}
    >
      {header ?? (
        <TopBar
          title={title}
          root={root}
          tone={tone}
          left={
            nav === "back" ? (
              <BackButton fallbackHref={fallbackHref} />
            ) : undefined
          }
          // 이 앱의 ✕ 닫기는 오른쪽에 있다(로그인 · 스캔 · 성분표 찍기)
          right={
            nav === "close" ? (
              <CloseButton fallbackHref={fallbackHref} />
            ) : undefined
          }
        />
      )}
      {!dark && status === "line" && <LoadingLine />}
      {!dark && status === "line-small" && <LoadingLine size="S" />}
      {!dark && status === "skeleton" && (
        <LoadingState
          skeleton={
            <div className="flex flex-col gap-5 px-5 pt-4">
              {Array.from({ length: rows }, (_, i) => (
                <div key={i} className="flex flex-col gap-2">
                  <Skeleton className="h-5 w-2/5" />
                  <Skeleton className="h-4 w-4/5" />
                </div>
              ))}
            </div>
          }
        />
      )}
      {tabBar && <TabBar />}
    </div>
  );
}
