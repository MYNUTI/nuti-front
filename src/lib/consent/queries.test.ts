import {
  MutationObserver,
  QueryClient,
  type MutationObserverOptions,
} from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "@/lib/api/client";
import { bodyKeys } from "@/lib/body/keys";
import { consentKeys } from "@/lib/consent/keys";
import { consentMutations } from "@/lib/consent/queries";
import { goalKeys } from "@/lib/goal/keys";
import { meKeys } from "@/lib/me/keys";
import { onboardingKeys } from "@/lib/onboarding/keys";
import { productKeys } from "@/lib/product/keys";
import { savedKeys } from "@/lib/saved/keys";
import { rankingKeys } from "@/lib/ranking/keys";
import { searchKeys } from "@/lib/search/keys";
import { stubDocumentCookie, stubWebLocks } from "@/test/browser";
import { captureEvents } from "@/test/events";
import { mockAdapter, success } from "@/test/http";

const originalAdapter = api.defaults.adapter;

function run<TData, TVariables>(
  options: MutationObserverOptions<TData, Error, TVariables>,
  queryClient: QueryClient,
  variables: TVariables,
) {
  return new MutationObserver(queryClient, options).mutate(variables);
}

const consents = [
  {
    item: "BODY_PROFILE",
    label: "몸 정보 수집·이용",
    required: false,
    agreed: true,
    changedAt: "2026-11-24T10:00:00",
    termsVersion: null,
    privacyVersion: null,
    documentVersion: "b1",
  },
];

describe("consentMutations.change", () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    stubWebLocks();
    queryClient = new QueryClient();
    for (const key of [
      goalKeys.mine(),
      meKeys.summary(),
      onboardingKeys.bootstrap(),
      productKeys.detail("7"),
    ])
      queryClient.setQueryData(key, {});
  });
  afterEach(() => {
    api.defaults.adapter = originalAdapter;
    vi.unstubAllGlobals();
  });

  const isInvalidated = (key: readonly unknown[]) =>
    queryClient.getQueryState(key)?.isInvalidated;

  it("동의 값과 동의문 판을 보내고, 응답으로 내 동의를 바꾼다", async () => {
    stubDocumentCookie();
    const mock = mockAdapter(() => success({ items: consents }));
    api.defaults.adapter = mock.adapter;

    await run(consentMutations.change(queryClient, "5-5b"), queryClient, {
      item: "BODY_PROFILE",
      agreed: true,
      documentVersion: "b1",
    });

    expect(mock.requests[0]).toMatchObject({
      method: "put",
      url: "/me/consents/BODY_PROFILE",
    });
    expect(JSON.parse(mock.requests[0].data as string)).toEqual({
      agreed: true,
      documentVersion: "b1",
    });
    expect(queryClient.getQueryData(consentKeys.mine())).toEqual(consents);
  });

  it("몸 정보 동의를 바꾸면 칼로리 구간을 쓰는 조회(상품·검색·저장)와 bootstrap을 다시 부른다", async () => {
    stubDocumentCookie();
    api.defaults.adapter = mockAdapter(() =>
      success({ items: consents }),
    ).adapter;
    const scoreKeys = [
      productKeys.detail("7"),
      productKeys.alternatives("7", "WEIGHT_LOSS"),
      searchKeys.result("두유", "WEIGHT_LOSS"),
      savedKeys.list("WEIGHT_LOSS"),
      rankingKeys.list({ category: "0703", goal: "WEIGHT_LOSS" }),
      rankingKeys.overview({ major: "07", goal: "WEIGHT_LOSS" }),
      rankingKeys.leaders({ goal: "WEIGHT_LOSS" }),
    ];
    for (const key of scoreKeys) queryClient.setQueryData(key, {});
    queryClient.setQueryData(bodyKeys.mine(), { values: { heightCm: 175 } });

    await run(consentMutations.change(queryClient, "5-5b"), queryClient, {
      item: "BODY_PROFILE",
      agreed: false,
    });

    expect(isInvalidated(onboardingKeys.bootstrap())).toBe(true);
    for (const key of scoreKeys) expect(isInvalidated(key)).toBe(true);
    expect(isInvalidated(goalKeys.mine())).toBe(false);
    // 철회하면 서버가 몸 정보를 지운다. 꺼진 조회는 다시 불리지 않아 값을 비운다
    expect(queryClient.getQueryData(bodyKeys.mine())).toBeUndefined();
  });

  it("몸 정보 동의를 켜면 저장한 몸 정보를 지우지 않고 다시 부른다", async () => {
    stubDocumentCookie();
    api.defaults.adapter = mockAdapter(() =>
      success({ items: consents }),
    ).adapter;
    queryClient.setQueryData(bodyKeys.mine(), { values: null });

    await run(consentMutations.change(queryClient, "5-5b"), queryClient, {
      item: "BODY_PROFILE",
      agreed: true,
    });

    expect(queryClient.getQueryData(bodyKeys.mine())).toEqual({
      values: null,
    });
    expect(isInvalidated(bodyKeys.mine())).toBe(true);
  });

  it("광고성 정보 수신은 계정 목표·점수 조회를 다시 부르지 않는다", async () => {
    stubDocumentCookie();
    api.defaults.adapter = mockAdapter(() =>
      success({ items: consents }),
    ).adapter;

    await run(consentMutations.change(queryClient, "5-5b"), queryClient, {
      item: "MARKETING",
      agreed: true,
    });

    expect(isInvalidated(onboardingKeys.bootstrap())).toBe(true);
    expect(isInvalidated(goalKeys.mine())).toBe(false);
    expect(isInvalidated(meKeys.summary())).toBe(false);
    expect(isInvalidated(productKeys.detail("7"))).toBe(false);
  });

  it.each([
    [
      "BODY_PROFILE",
      true,
      [
        ["consent_change", { item: "BODY_PROFILE", agreed: true }],
        ["body_profile_consent", { document_version: "b1" }],
      ],
    ],
    [
      "BODY_PROFILE",
      false,
      [
        ["consent_change", { item: "BODY_PROFILE", agreed: false }],
        ["body_profile_clear", undefined],
      ],
    ],
    [
      "MARKETING",
      true,
      [["consent_change", { item: "MARKETING", agreed: true }]],
    ],
  ] as const)(
    "%s를 %s로 바꾸면 이벤트를 남긴다",
    async (item, agreed, sent) => {
      const events = captureEvents();
      stubDocumentCookie();
      const mock = mockAdapter(() => success({ items: consents }));
      api.defaults.adapter = mock.adapter;

      await run(consentMutations.change(queryClient, "5-5b"), queryClient, {
        item,
        agreed,
      });
      expect(
        (await events.sent(sent.length)).map((e) => [e.name, e.props]),
      ).toEqual(sent);
    },
  );
});
