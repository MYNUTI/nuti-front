import { Button } from "@/components/common/button";

/**
 * 앱 안 브라우저에서 카메라가 열렸을 때 카메라 위 안내 줄(【최종】 3-1(앱 안에서 카메라가 열렸을 때) 9846:19814 · 3-7 메모 ·
 * 기능명세 SCAN_005 · CTRB_003 11-23). 바깥으로 열 방법이 없는 앱(아이폰 인스타그램 등)은 글자만 보인다
 */
export function InAppCameraNotice({
  externalUrl,
}: {
  externalUrl: string | null;
}) {
  return (
    <div className="absolute inset-x-0 top-[calc(var(--safe-top)+52px)] z-10 flex items-center gap-2 bg-black/60 py-2 pr-2 pl-4">
      <p className="min-w-0 flex-1 text-body2 text-white">
        이 앱 안에서는 카메라가 열리지 않을 수 있어요
      </p>
      {externalUrl && (
        <Button kind="text" size="S" asChild>
          <a href={externalUrl} className="text-brand-primary">
            다른 브라우저로 열기
          </a>
        </Button>
      )}
    </div>
  );
}
