import { afterEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api/errors";
import { stubLocalStorage } from "@/test/browser";

import {
  clearRequestDraft,
  clearSentDraft,
  keepFailedDraft,
  readRequestDraft,
  writeRequestDraft,
} from "./request-draft";

afterEach(() => {
  vi.unstubAllGlobals();
});

const PLAIN = { gtin: null, originKeyword: null };
const SCANNED = { gtin: "08801000000036", originKeyword: null } as const;
const SEARCHED = { gtin: null, originKeyword: "두유" };
const TYPED = { name: "검은콩 두유", brand: "시험식품" };

describe("보내지 못한 제품 요청", () => {
  it("같은 바코드 · 검색어로 다시 열거나 홈 · 기록에서 열면 채운다", () => {
    stubLocalStorage();
    writeRequestDraft({ ...TYPED, ...SCANNED });
    expect(readRequestDraft(SCANNED)).toEqual(TYPED);
    expect(readRequestDraft(PLAIN)).toEqual(TYPED);
    writeRequestDraft({ ...TYPED, ...SEARCHED });
    expect(readRequestDraft(SEARCHED)).toEqual(TYPED);
  });

  it("다른 바코드 · 검색어로 열면 다른 제품이라 채우지 않는다", () => {
    stubLocalStorage();
    writeRequestDraft({ ...TYPED, ...SCANNED });
    expect(
      readRequestDraft({ gtin: "08801000000043", originKeyword: null }),
    ).toBeNull();
    expect(readRequestDraft(SEARCHED)).toBeNull();
    writeRequestDraft({ ...TYPED, ...PLAIN });
    expect(readRequestDraft(SCANNED)).toBeNull();
  });

  it("지웠거나 깨진 값이거나 저장소가 막혔으면 없는 것으로 본다", () => {
    const store = stubLocalStorage();
    writeRequestDraft({ ...TYPED, ...PLAIN });
    clearRequestDraft();
    expect(readRequestDraft(PLAIN)).toBeNull();
    for (const raw of ["{", "3", '{"name":1,"brand":""}']) {
      store.set("nuti_request_draft_v1", raw);
      expect(readRequestDraft(PLAIN)).toBeNull();
    }
    const blocked = () => {
      throw new Error("SecurityError");
    };
    vi.stubGlobal("localStorage", {
      getItem: blocked,
      setItem: blocked,
      removeItem: blocked,
    });
    expect(readRequestDraft(PLAIN)).toBeNull();
    expect(() => writeRequestDraft({ ...TYPED, ...PLAIN })).not.toThrow();
    expect(() => clearRequestDraft()).not.toThrow();
  });

  it("응답이 없거나 서버 오류면 남기고, 서버가 거절했으면 지운다", () => {
    stubLocalStorage();
    const fail = (status: number | null, code: ApiError["code"]) =>
      keepFailedDraft(new ApiError({ status, code, message: "" }), {
        ...TYPED,
        ...SCANNED,
      });
    for (const [status, code] of [
      [null, "NETWORK_ERROR"],
      [null, "TIMEOUT"],
      [500, "INTERNAL_SERVER_ERROR"],
    ] as const) {
      clearRequestDraft();
      fail(status, code);
      expect(readRequestDraft(SCANNED)).toEqual(TYPED);
    }
    fail(400, "BAD_REQUEST");
    expect(readRequestDraft(SCANNED)).toBeNull();
  });

  it("보냈으면 지우되, 다른 바코드 · 검색어로 남긴 것은 둔다", () => {
    stubLocalStorage();
    writeRequestDraft({ ...TYPED, ...SCANNED });
    clearSentDraft(SEARCHED);
    expect(readRequestDraft(SCANNED)).toEqual(TYPED);
    clearSentDraft(PLAIN);
    expect(readRequestDraft(SCANNED)).toBeNull();
  });
});
