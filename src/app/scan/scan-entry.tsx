"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { detectCameraPlace } from "@/components/scan/camera-place";
import { consumeHandoff, scanHandoffUrl } from "@/components/scan/scan-handoff";
import { ScanStage } from "@/components/scan/scan-stage";
import { readDeviceGoal } from "@/lib/goal/device";
import { logEvent, logScanEvent } from "@/lib/logging/track";
import {
  forgetCameraAllowed,
  isCameraAllowedBefore,
} from "@/lib/scan/camera-allowed";
import type { Gtin } from "@/lib/scan/types";

import { CameraOff } from "./camera-off";
import { CameraPermission } from "./camera-permission";

/*
 * 스캔에 들어오면 카메라 권한부터 본다. 디자인 메모: 한 번 허용하면 다음부터는 0-3 없이 바로 3-1.
 *   허용됨 → 3-1 스캔 · 거부됨 → 0-3x · 아직 안 물어봄·알 수 없음 → 허용한 적이 있으면 3-1, 없으면 0-3 권한 안내
 * 권한 창은 스캐너가 카메라를 열 때(getUserMedia) 뜬다. 그래서 「카메라 허용하기」는 스캐너를 띄우기만 하고,
 * 거기서 거부하면 스캐너가 알려 0-3x로 간다.
 * 그보다 먼저 PC면 홈으로 보내 안내 시트를 띄운다. 앱 안 브라우저는 막지 않고 카메라를 열어 보고(카메라 위 안내 줄),
 * 안 열리면 홈 위 시트로 보낸다(기능명세 SCAN_005 11-23).
 * 그 시트에서 사진·번호로 찾으면 ?gtin=·?manual=sheet로 다시 들어와 카메라 없이 결과를 보인다.
 */
type Step =
  | { name: "checking" | "ask" }
  /** 3-1. inApp: 앱 안 브라우저라 막지 않고 카메라를 열어 본다(SCAN_005). primed: 0-3 권한 안내에서 왔다 */
  | {
      name: "scan";
      /** alreadyDenied: 들어올 때 이미 권한이 꺼져 있었다 */
      inApp?: { externalUrl: string | null; alreadyDenied: boolean };
      primed?: boolean;
    }
  /** 0-3x. stillOff: 「카메라 다시 켜기」를 눌렀는데 아직 꺼져 있음 */
  | { name: "denied"; stillOff?: boolean }
  /** 0-3x의 카메라 없이 찾기. 카메라가 꺼진 채로 스캔 화면의 사진·번호 입력을 쓴다 */
  | {
      name: "no-camera";
      gtin?: Gtin;
      /** gtin이 주소(`?gtin=`)로 왔다 */
      fromUrl?: boolean;
      manual?: boolean;
      cameraOff?: boolean;
      /** 들어올 때 연 번호 입력을 닫으면 돌아갈 곳(0-3x · 홈 위 카메라를 못 여는 곳 시트) */
      back?: "denied" | "home" | "sheet";
    };

function queryCamera(): Promise<PermissionState | "unknown"> {
  // permissions.query가 없거나 "camera"를 모르는 브라우저는 알 수 없음으로 둔다
  const query =
    navigator.permissions?.query({ name: "camera" }) ??
    Promise.reject(new Error("permissions API 없음"));
  return query.then(
    (status) => status.state,
    () => "unknown" as const,
  );
}

/** 카메라를 켜는 창에서 거부했다 */
function logCameraDenied(primed: boolean) {
  logScanEvent({ result: "PERMISSION_DENIED", surface: "3-1" });
  logEvent("permission_denied", {
    screen: "3-1",
    props: { type: "camera", primed },
  });
}

export function ScanEntry({
  gtin,
  manual = false,
  manualFromSheet = false,
}: {
  /** 카메라를 못 여는 곳 시트에서 사진으로 읽은 바코드 */
  gtin?: Gtin;
  /** 카메라를 못 여는 곳 시트의 「바코드 번호 입력」 */
  manual?: boolean;
  /** 그 시트에서 눌러 왔다(`?manual=sheet`) */
  manualFromSheet?: boolean;
}) {
  const router = useRouter();
  // 0-3x 「카메라 다시 켜기」를 눌렀다
  const [retried, setRetried] = useState(false);
  const [step, setStep] = useState<Step>(
    gtin || manual
      ? {
          name: "no-camera",
          gtin,
          fromUrl: !!gtin,
          manual,
          cameraOff: true,
          // 홈 위 「카메라를 못 여는 곳」 시트의 「바코드 번호 입력」으로 왔다(`manual=sheet`면 그 시트에서 눌러 와 뒤로 가면 된다)
          back: manualFromSheet ? "sheet" : manual ? "home" : undefined,
        }
      : { name: "checking" },
  );

  useEffect(() => {
    if (step.name !== "checking") return;
    // 앱 안 브라우저의 「다른 브라우저로 열기」로 왔으면 「#」 뒤의 목표를 첫 화면 전에 기기에 저장하고 주소에서 지운다(SCAN_005 12-14)
    const cleaned = consumeHandoff(window.location);
    if (cleaned) history.replaceState(history.state, "", cleaned);
    const place = detectCameraPlace();
    if (place.kind === "pc") {
      router.replace("/home?sheet=no-camera");
      return;
    }
    let cancelled = false;
    void queryCamera().then((state) => {
      if (cancelled) return;
      if (place.kind === "in-app") {
        // 앱 안 브라우저는 0-3 · 0-3x 없이 막지 않고 카메라를 열어 본다. 안 열리면 ScanStage가 홈 위 시트로 보낸다(SCAN_005)
        setStep({
          name: "scan",
          inApp: {
            alreadyDenied: state === "denied",
            externalUrl: place.openExternal
              ? place.openExternal(
                  scanHandoffUrl(window.location.origin, readDeviceGoal()),
                )
              : null,
          },
        });
        return;
      }
      // 카메라 권한이 이미 거부돼 있었다(스캐너를 열기 전). 스캐너가 연 뒤 거부된 것은 아래 `onPermissionDenied`가 센다
      if (state === "denied") {
        logScanEvent({ result: "PERMISSION_DENIED", surface: "3-1" });
        forgetCameraAllowed();
      }
      setStep(
        // 이 기기에서 허용한 적이 있으면 권한 상태를 읽을 수 없거나 「매번 묻기」(prompt)여도 바로 3-1(ONB_007)
        state === "denied"
          ? { name: "denied" }
          : state === "granted" || isCameraAllowedBefore()
            ? { name: "scan" }
            : { name: "ask" },
      );
    });
    return () => {
      cancelled = true;
    };
  }, [step.name, router]);

  const retry = () => {
    // 【최종】 0-3x 아직 꺼져 있음: 거부로 확인되면 머물며 버튼 위 문장. 나머지는 스캐너가 다시 확인한다
    setRetried(true);
    void queryCamera().then((state) => {
      setStep(
        state === "denied"
          ? { name: "denied", stillOff: true }
          : { name: "scan" },
      );
    });
  };

  switch (step.name) {
    // 확인은 순간이라 그 사이 안내 화면이 번쩍이지 않게 아무것도 그리지 않는다
    case "checking":
      return null;
    case "ask":
      return (
        <CameraPermission
          onAllow={() => setStep({ name: "scan", primed: true })}
        />
      );
    case "denied":
      return (
        <CameraOff
          stillOff={!!step.stillOff}
          onRetry={retry}
          onPhotoGtin={(gtin) => setStep({ name: "no-camera", gtin })}
          onManual={() =>
            setStep({ name: "no-camera", manual: true, back: "denied" })
          }
        />
      );
    case "scan":
    case "no-camera":
      return (
        // 3-1은 하단 탭 없이 화면 전체가 카메라다(✕로 홈)
        <main>
          <ScanStage
            initialGtin={step.name === "no-camera" ? step.gtin : null}
            initialFromUrl={step.name === "no-camera" && !!step.fromUrl}
            initialManualOpen={step.name === "no-camera" && step.manual}
            onEntryManualDismiss={
              step.name === "no-camera" && step.back
                ? step.back === "denied"
                  ? () => setStep({ name: "denied" })
                  : step.back === "sheet"
                    ? // 시트에서 눌러 왔으니 뒤로 가면 그 시트다(바꿔 가면 같은 기록이 겹쳐 뒤로 가기에 시트가 다시 뜬다)
                      () => router.back()
                    : () => router.replace("/home?sheet=no-camera")
                : undefined
            }
            inApp={
              step.name === "scan" && step.inApp
                ? {
                    externalUrl: step.inApp.externalUrl,
                    onCameraFail: () => router.replace("/home?sheet=no-camera"),
                  }
                : undefined
            }
            cameraOff={step.name === "no-camera" && step.cameraOff}
            // 0-3x · 카메라를 못 여는 곳에서 카메라 없이 찾았다(점수 없는 제품은 3-6 전체 화면)
            withoutCamera={step.name === "no-camera"}
            onPermissionDenied={
              step.name !== "scan"
                ? undefined
                : step.inApp
                  ? // 앱 안 브라우저는 거부여도 0-3x가 아니라 홈 위 시트(inApp.onCameraFail)라 로그만 남긴다
                    step.inApp.alreadyDenied
                    ? () =>
                        logScanEvent({
                          result: "PERMISSION_DENIED",
                          surface: "3-1",
                        })
                    : () => logCameraDenied(false)
                  : () => {
                      logCameraDenied(!!step.primed);
                      forgetCameraAllowed();
                      // 「카메라 다시 켜기」로 열었다가 다시 거부되면 「아직 꺼져 있어요」(권한 상태를 읽을 수 없거나 「매번 묻기」인 브라우저)
                      setStep({ name: "denied", stillOff: retried });
                    }
            }
          />
        </main>
      );
  }
}
