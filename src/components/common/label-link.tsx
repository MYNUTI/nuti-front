"use client";

import Link from "next/link";
import { useState } from "react";
import { createPortal } from "react-dom";

import { Toast } from "@/components/common/toast";
import { LABEL_OPEN } from "@/lib/label-open";

const NOT_READY = "영양성분표 찍기는 준비 중이에요.";

/*
 * 3-7 영양성분표 찍기로 가는 링크. 열기 전(`LABEL_OPEN`)에는 같은 모양의 버튼으로 두고 누르면 「준비 중」 알림을 띄운다.
 * 알림은 시트 · 아래 고정 줄 안에서도 화면 기준으로 놓이게 body에 붙인다
 */
export function LabelLink({
  href,
  onNavigate,
  hideRequestHint = false,
  toastClassName,
  children,
  ...props
}: {
  href: string;
  /** 3-7로 갈 때만 부른다(「준비 중」 알림만 띄울 때는 부르지 않는다) */
  onNavigate?: () => void;
  /** 「제품 요청하기로 보내 주세요」를 뺀다. 이미 3-6 제품 요청하기이거나, 요청해도 점수가 나오지 않는 제품일 때 */
  hideRequestHint?: boolean;
  /** 알림 자리(기본은 `Toast`의 자리) */
  toastClassName?: string;
  className?: string;
  "aria-describedby"?: string;
  children: React.ReactNode;
}) {
  const [taps, setTaps] = useState(0);

  if (LABEL_OPEN)
    return (
      <Link href={href} onClick={onNavigate} {...props}>
        {children}
      </Link>
    );

  return (
    <>
      <button type="button" onClick={() => setTaps((n) => n + 1)} {...props}>
        {children}
      </button>
      {taps > 0 &&
        createPortal(
          <Toast
            key={taps}
            message={
              hideRequestHint
                ? NOT_READY
                : `${NOT_READY} 지금은 제품 요청하기로 보내 주세요.`
            }
            className={toastClassName}
          />,
          document.body,
        )}
    </>
  );
}
