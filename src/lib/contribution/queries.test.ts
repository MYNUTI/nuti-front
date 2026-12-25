import { MutationObserver, QueryClient } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "@/lib/api/client";
import { contributionMutations } from "@/lib/contribution/queries";
import type { ReportInput } from "@/lib/contribution/types";
import { meKeys } from "@/lib/me/keys";
import { stubDocumentCookie, stubWebLocks } from "@/test/browser";
import { mockAdapter, success } from "@/test/http";

const originalAdapter = api.defaults.adapter;

describe("contributionMutations.requestAnalysis", () => {
  beforeEach(() => {
    stubDocumentCookie();
    stubWebLocks();
  });
  afterEach(() => {
    api.defaults.adapter = originalAdapter;
    vi.unstubAllGlobals();
  });

  it("접수 뒤 마이 · 내 기여를 다시 부른다", async () => {
    api.defaults.adapter = mockAdapter(() =>
      success({
        requestId: 3,
        type: "NEW_PRODUCT",
        requestCount: 1,
        status: "ANALYZING",
        statusLabel: "분석 중",
        alreadyRequested: false,
        message: "요청을 받았어요. 분석이 끝나면 바로 볼 수 있어요.",
      }),
    ).adapter;
    const queryClient = new QueryClient();
    queryClient.setQueryData(meKeys.summary(), {});
    queryClient.setQueryData(meKeys.contributions(), {});

    const onSent = vi.fn();
    await new MutationObserver(
      queryClient,
      contributionMutations.requestAnalysis(queryClient, onSent),
    ).mutate({ type: "NEW_PRODUCT", keyword: "두유" });

    expect(onSent).toHaveBeenCalledOnce();

    expect(queryClient.getQueryState(meKeys.summary())?.isInvalidated).toBe(
      true,
    );
    expect(
      queryClient.getQueryState(meKeys.contributions())?.isInvalidated,
    ).toBe(true);
  });
});

describe("contributionMutations.reportProduct", () => {
  beforeEach(() => {
    stubDocumentCookie();
    stubWebLocks();
  });
  afterEach(() => {
    api.defaults.adapter = originalAdapter;
    vi.unstubAllGlobals();
  });

  it("제보 뒤 내 기여를 다시 부른다", async () => {
    api.defaults.adapter = mockAdapter(() =>
      success({
        reportIds: [5],
        duplicateTypes: [],
        duplicate: false,
        status: "RECEIVED",
        statusLabel: "확인 중",
        message: "보내 주셔서 고마워요.",
      }),
    ).adapter;
    const queryClient = new QueryClient();
    queryClient.setQueryData(meKeys.contributions(), {});

    const input: ReportInput = { productId: "7", reportTypes: ["NUTRITION"] };
    const onSent = vi.fn();
    await new MutationObserver(
      queryClient,
      contributionMutations.reportProduct(queryClient, onSent),
    ).mutate(input);

    expect(onSent).toHaveBeenCalledExactlyOnceWith(input);

    expect(
      queryClient.getQueryState(meKeys.contributions())?.isInvalidated,
    ).toBe(true);
  });
});
