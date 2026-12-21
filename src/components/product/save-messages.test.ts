import { describe, expect, it } from "vitest";

import { ApiError } from "@/lib/api/errors";

import { SAVE_FAILED, SAVE_LIMIT, saveFailure } from "./save-messages";

describe("saveFailure", () => {
  it("200개 한도는 명세 문장, 그 밖에 서버가 거절했으면 서버 문구를 보인다", () => {
    const limit = new ApiError({
      status: 409,
      code: "SAVE_LIMIT_EXCEEDED",
      message: "저장은 200개까지 할 수 있어요.",
    });
    expect(saveFailure(limit, SAVE_FAILED)).toBe(SAVE_LIMIT);
    const notFound = new ApiError({
      status: 404,
      code: "PRODUCT_NOT_FOUND",
      message: "제품을 찾을 수 없습니다.",
    });
    expect(saveFailure(notFound, SAVE_FAILED)).toBe("제품을 찾을 수 없습니다.");
  });

  it("세션 만료 · 취소는 다른 곳이 맡아 띄우지 않는다", () => {
    expect(
      saveFailure(
        new ApiError({ status: 401, code: "UNAUTHORIZED", message: "" }),
        SAVE_FAILED,
      ),
    ).toBeNull();
    expect(
      saveFailure(
        new ApiError({ status: null, code: "CANCELED", message: "" }),
        SAVE_FAILED,
      ),
    ).toBeNull();
  });

  it("연결 실패 · 서버 오류는 명세 문장", () => {
    expect(
      saveFailure(
        new ApiError({
          status: 500,
          code: "INTERNAL_SERVER_ERROR",
          message: "",
        }),
        SAVE_FAILED,
      ),
    ).toBe(SAVE_FAILED);
    expect(saveFailure(new Error("x"), SAVE_FAILED)).toBe(SAVE_FAILED);
  });
});
