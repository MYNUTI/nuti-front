import { expect, it, vi } from "vitest";

import { leaveClosedLabel } from "./leave-closed-label";

const { redirect } = vi.hoisted(() => ({ redirect: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect }));
vi.mock("@/lib/label-open", () => ({ LABEL_OPEN: false }));

it("바코드만 이어 3-6 제품 요청하기로 보낸다", () => {
  leaveClosedLabel({ gtin: "8801062633029", name: "웨하스", product: "7" });
  expect(redirect).toHaveBeenLastCalledWith(
    "/contribute/request?gtin=08801062633029",
  );
});

it("바코드가 없거나 틀리면 값 없이 보낸다", () => {
  leaveClosedLabel({ gtin: "abc" });
  expect(redirect).toHaveBeenLastCalledWith("/contribute/request");
});
