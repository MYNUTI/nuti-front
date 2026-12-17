"use client";

import { useRef, useState } from "react";
import { toGtin14 } from "@/lib/scan/gtin";
import type { Gtin } from "@/lib/scan/types";
import { getPhotoDetector } from "@/lib/scan/wasm";

/** 브라우저가 열지 못한 사진(HEIC 등). 시트에 「JPG · PNG 사진으로 골라 주세요.」를 더한다 */
class UnreadableImageError extends Error {}

async function decodeImage(file: File): Promise<string | null> {
  const detector = await getPhotoDetector();
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new UnreadableImageError();
  });
  try {
    const [barcode] = await detector.detect(bitmap);
    return barcode?.rawValue ?? null;
  } finally {
    bitmap.close();
  }
}

/**
 * 고른 이미지에서 바코드를 한 번 읽는다. 버튼 모양은 쓰는 쪽이 정하도록 숨긴 input과 여는 함수만 준다.
 *
 * `capture`를 붙이지 않는다 — 붙이면 카메라 앱이 바로 열려 앨범을 고를 수 없다. 없으면
 * 시스템 선택기가 "사진 찍기"와 "라이브러리에서 선택"을 모두 제공한다.
 *
 * 정지 이미지는 카메라 앱이 초점을 맞춰 저장한 결과라 한 장으로 확정한다. 연속 프레임
 * 확정은 라이브 스트림에만 필요하다.
 *
 * 못 찾아도 다른 입력 방법으로 넘기지 않는다. 다시 고르면 해결되는 경우가 많으므로
 * 결과만 알린다. 바코드가 없는 사진과 열지 못한 사진은 같은 시트(3-1 사진 못 읽음)이고, 열지 못한 사진(형식 오류)이면
 * `formatError`가 참이라 시트가 「JPG · PNG 사진으로 골라 주세요.」를 더한다(기능명세 SCAN_002 11-23).
 * 읽는 동안 버튼 글자는 「바코드를 읽고 있어요」(`PHOTO_READING`)
 */
/** 사진을 읽는 동안 버튼 글자(기능명세 SCAN_002) */
export const PHOTO_READING = "바코드를 읽고 있어요";

export function useImageBarcode({
  onGtin,
  onMiss,
}: {
  onGtin: (gtin: Gtin) => void;
  onMiss: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [reading, setReading] = useState(false);
  const [formatError, setFormatError] = useState(false);

  const handleFile = async (file: File) => {
    setReading(true);
    setFormatError(false);
    let raw: string | null;
    try {
      raw = await decodeImage(file);
    } catch (error) {
      // WASM 로드 실패, 브라우저가 디코딩 못 하는 이미지 형식 등
      setFormatError(error instanceof UnreadableImageError);
      onMiss();
      return;
    } finally {
      setReading(false);
    }

    // 디코드 중에 카메라가 다른 바코드를 확정했더라도 사진 결과가 이긴다. 사진 선택은
    // 사용자가 방금 한 명시적 행동이고, 선택기에서 돌아온 직후 카메라에 우연히 잡힌 값보다
    // 의도에 가깝다.
    if (raw) onGtin(toGtin14(raw));
    else onMiss();
  };

  const input = (
    <input
      ref={inputRef}
      type="file"
      accept="image/*"
      hidden
      onChange={(event) => {
        const file = event.target.files?.[0];
        // 같은 파일을 다시 골라도 change가 발생하도록 비운다.
        event.target.value = "";
        if (file) void handleFile(file);
      }}
    />
  );

  return {
    input,
    open: () => inputRef.current?.click(),
    reading,
    formatError,
  };
}
