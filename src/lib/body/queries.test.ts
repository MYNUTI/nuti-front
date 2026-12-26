import {
  MutationObserver,
  QueryClient,
  type MutationObserverOptions,
} from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { api } from "@/lib/api/client";
import { bodyKeys } from "@/lib/body/keys";
import { bodyMutations } from "@/lib/body/queries";
import { productKeys } from "@/lib/product/keys";
import { rankingKeys } from "@/lib/ranking/keys";
import { savedKeys } from "@/lib/saved/keys";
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

describe("bodyMutations.save", () => {
  afterEach(() => {
    api.defaults.adapter = originalAdapter;
    vi.unstubAllGlobals();
  });

  it("응답으로 내 몸 정보를 바꾸고 점수를 담은 조회를 다시 부른다", async () => {
    stubWebLocks();
    stubDocumentCookie();
    api.defaults.adapter = mockAdapter(() =>
      success({
        consented: true,
        saved: true,
        gender: "FEMALE",
        birthYear: 1990,
        heightCm: 160,
        weightKg: 55,
        activityLevel: "ACTIVE",
        dailyKcal: 2210,
        kcalBand: 2000,
        updatedAt: "2026-12-13T10:00:00",
      }),
    ).adapter;
    const queryClient = new QueryClient();
    const scoreKeys = [
      productKeys.detail("7"),
      savedKeys.list("WEIGHT_LOSS"),
      rankingKeys.leaders({ goal: "WEIGHT_LOSS" }),
    ];
    for (const key of scoreKeys) queryClient.setQueryData(key, {});

    await run(bodyMutations.save(queryClient, "5-7b"), queryClient, {
      gender: "FEMALE",
      birthYear: 1990,
      heightCm: 160,
      weightKg: 55,
      activity: "ACTIVE",
      dailyKcal: 2210,
    });

    expect(queryClient.getQueryData(bodyKeys.mine())).toMatchObject({
      dailyKcal: 2210,
      kcalBand: 2000,
    });
    for (const key of scoreKeys)
      expect(queryClient.getQueryState(key)?.isInvalidated).toBe(true);
  });

  it("body_profile_set에 몸 정보나 칼로리 기준을 넣지 않는다", async () => {
    const events = captureEvents();
    stubWebLocks();
    stubDocumentCookie();
    api.defaults.adapter = mockAdapter(() =>
      success({ consented: true, saved: true, kcalBand: 2500 }),
    ).adapter;
    const queryClient = new QueryClient();

    await run(bodyMutations.save(queryClient, "5-7b"), queryClient, {
      gender: "FEMALE",
      birthYear: 1990,
      heightCm: 160,
      weightKg: 55,
      activity: "ACTIVE",
      dailyKcal: 2210,
    });

    expect(await events.sent(1)).toMatchObject([
      { name: "body_profile_set", screen: "5-7b", props: undefined },
    ]);
  });
});
