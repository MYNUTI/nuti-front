"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { Toast } from "@/components/common/toast";
import { usePickBarcodeProduct } from "@/lib/product/queries";
import {
  clearPickFor,
  PICK_THANKS,
  PICK_VIA_PARAM,
  PICK_VIA_VALUE,
  PICKED_PARAM,
  readPickFor,
} from "@/lib/scan/pick";

import { useProductToast } from "./product-actions";

/** 주소에서 고르기 표식(`?picked=` · `?via=`)을 지운다. 화면을 다시 그리지 않게 history로 바꾼다 */
function stripPickMarks() {
  const rest = new URLSearchParams(window.location.search);
  if (!rest.has(PICKED_PARAM) && !rest.has(PICK_VIA_PARAM)) return;
  rest.delete(PICKED_PARAM);
  rest.delete(PICK_VIA_PARAM);
  const query = rest.toString();
  window.history.replaceState(
    window.history.state,
    "",
    window.location.pathname + (query ? `?${query}` : ""),
  );
}

/**
 * 3-2 제품 결과(바코드를 이 제품으로 이었을 때, 【최종】 9306:11777). 「이 제품인가요?」 · 점수 없는 제품 시트(3-6)에서
 * - 「맞아요」로 왔으면(`?picked=1`) 스캔 화면이 이미 서버에 알렸으니 알림만 띄운다.
 * - 「아니에요」나 3-6 시트의 「이름으로 찾기」 뒤 검색에서 이 제품을 골랐으면(`?via=pick` + 이 탭의 바코드) 그 바코드에
 *   이 제품을 서버에 알리고(`CONFIRM`), 받아들여지면 같은 알림(메모 「이럴 땐」). 표식만 있고 이 탭의 바코드가 없으면(공유된 주소 등) 아무것도 보내지 않는다.
 * 표식과 바코드는 한 번 쓰고 지운다(새로 고치거나 뒤로 와도 다시 알리지 않게, `lib/scan/pick.ts`)
 */
function usePickNotice(productId: string, onThanks: () => void) {
  const params = useSearchParams();
  const pick = usePickBarcodeProduct();
  const handled = useRef(false);
  const picked = params.get(PICKED_PARAM) === "1";
  const viaPick = params.get(PICK_VIA_PARAM) === PICK_VIA_VALUE;

  useEffect(() => {
    if (handled.current || (!picked && !viaPick)) return;
    handled.current = true;
    stripPickMarks();
    if (picked) {
      onThanks();
      return;
    }
    const barcode = readPickFor();
    clearPickFor();
    if (barcode)
      // 개발 모드(StrictMode)는 effect를 다시 붙이는 사이 `mutate` 콜백을 잃어 요청 Promise로 받는다. 실패하면 알림 없이 둔다
      pick
        .mutateAsync({ barcode, productId, kind: "CONFIRM" })
        .then(onThanks, () => {});
    // 붙을 때 한 번만
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

/** 3-2. 알림은 담기 · 공유와 같은 알림 띠로 띄운다 */
export function PickNotice({ productId }: { productId: string }) {
  const showToast = useProductToast();
  usePickNotice(productId, () => showToast({ message: PICK_THANKS }));
  return null;
}

/** 고른 제품이 점수 없는 제품이라 3-2 주소가 3-6을 그릴 때. 점수가 있을 때와 같게 알린다(SCAN_008, 12-29 기획) */
export function NoScorePickNotice({ productId }: { productId: string }) {
  const [thanked, setThanked] = useState(false);
  usePickNotice(productId, () => setThanked(true));
  return (
    thanked && (
      <Toast
        message={PICK_THANKS}
        // 3-6의 다른 알림(`ReportAction`)과 같은 자리: 아래 고정 버튼 줄 위 12
        className="bottom-[calc(76px+max(var(--safe-bottom),12px))]"
      />
    )
  );
}
