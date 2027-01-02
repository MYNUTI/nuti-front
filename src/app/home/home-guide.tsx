"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";

import { Coachmark } from "@/components/common/coachmark";
import { useCameraPlace } from "@/components/scan/use-camera-place";
import { logEvent } from "@/lib/logging/track";
import {
  isHomeGuideSeen,
  rememberHomeGuideSeen,
} from "@/lib/onboarding/storage";

/*
 * 2-1g 홈 가이드 1/2·2/2. 1-5 목표 선택 바로 뒤 홈 위에 띄운다(ONB_010).
 * 디자인 메모: 1/2는 스캔 버튼, 2/2는 검색칸만 밝힌다. 밝힌 자리를 누르면 가이드를 닫고 그 기능으로 간다(스캔 → 0-3 ·
 * 3-1, 검색 → 2-3). 11-04에는 누를 수 없게 했으나 【최종】 메모 · 기능명세가 그대로라 맞췄다(2026-12-14).
 * PC(3-1 스캔의 「카메라를 못 여는 곳」과 같은 판정)는 바코드를 찍을 수 없어 1/2 없이 2/2만 PC용 글로 보인다(【최종】 10262:26286).
 * 건너뛰기·시작하기·Esc는 가이드를 닫고 홈(첫 방문)을 그대로 보인다. 말풍선 밖(막)을 누르면 1/2는 2/2로, 2/2는 닫는다.
 * 닫으면(어느 쪽이든) 본 사실을 기기에 남기고, 이미 본 기기는 주소에 `?guide=1`이 있어도 띄우지 않는다(새로 고침 · 뒤로 가기).
 * 장이 보일 때마다 이벤트 `onboarding_step`을 보낸다.
 * 단계마다 key를 달리해 2/2로 넘어갈 때 초점을 새 말풍선으로 다시 옮긴다.
 */
const subscribe = () => () => {};

export function HomeGuide() {
  const router = useRouter();
  const pc = useCameraPlace()?.kind === "pc";
  const [passedScan, setPassedScan] = useState(false);
  const step = pc || passedScan ? 2 : 1;
  // 본 기록은 브라우저에만 있다. 서버 렌더 · 하이드레이션 중에는 모르는 것(null)으로 두고 띄우지도 지우지도 않는다
  // (서버 값을 「봤음」으로 두면 하이드레이션 중 아래 effect가 주소를 바꿔 처음 보는 사람의 가이드가 닫힌다)
  const seen = useSyncExternalStore<boolean | null>(
    subscribe,
    isHomeGuideSeen,
    () => null,
  );
  const close = () => {
    rememberHomeGuideSeen();
    router.replace("/home", { scroll: false });
  };
  const go = (href: string) => {
    rememberHomeGuideSeen();
    router.push(href);
  };

  // 이미 본 기기는 띄우지 않고 주소의 표시만 뺀다
  useEffect(() => {
    if (seen) router.replace("/home", { scroll: false });
  }, [seen, router]);

  const shown = seen === false;
  useEffect(() => {
    if (!shown) return;
    const screen = step === 1 ? "2-1g-1" : "2-1g-2";
    logEvent("onboarding_step", { screen, props: { screen } });
  }, [shown, step]);

  if (!shown) return null;

  const linkClass = "text-body2-bold text-brand-link";

  if (step === 1) {
    return (
      <Coachmark
        key="scan"
        onClose={close}
        target="scan"
        shape="circle"
        padding={6}
        placement="above"
        onOutside={() => setPassedScan(true)}
        onTarget={{ label: "바코드 찍기", onPress: () => go("/scan") }}
        title="여기를 눌러 바코드를 찍어요"
        actions={
          <>
            <button
              type="button"
              onClick={close}
              className="text-body2-medium text-text-sub"
            >
              건너뛰기
            </button>
            <button
              type="button"
              onClick={() => setPassedScan(true)}
              className={linkClass}
            >
              다음
            </button>
          </>
        }
      />
    );
  }

  return (
    <Coachmark
      key="search"
      onClose={close}
      onOutside={close}
      onTarget={{ label: "검색", onPress: () => go("/search") }}
      target="search"
      shape="rounded"
      padding={4}
      placement="below"
      tailOffset={32}
      title={
        pc ? "PC에서는 이름으로 찾아요" : "바코드가 없으면 이름으로 찾아요"
      }
      body={
        pc
          ? "바코드를 찍을 때와\n같은 점수가 나와요."
          : "이름으로 찾아도\n같은 점수가 나와요."
      }
      actions={
        <button type="button" onClick={close} className={linkClass}>
          시작하기
        </button>
      }
    />
  );
}
