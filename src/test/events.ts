import { onTestFinished, vi } from "vitest";
import { api } from "@/lib/api/client";

type CapturedEvent = {
  name: string;
  screen?: string;
  props?: unknown;
  headers: Headers;
};

/**
 * 이벤트 전송을 켜고 `/events`로 나간 이벤트를 받는다. 이벤트는 fetch adapter로 보내 `mockAdapter`를 거치지 않는다.
 * 테스트가 끝나면 되돌린다
 */
export function captureEvents() {
  const { env, baseURL } = api.defaults;
  const events: CapturedEvent[] = [];
  vi.stubEnv("NEXT_PUBLIC_LOGGING_ENABLED", "true");
  api.defaults.baseURL = "http://nuti.test/api";
  api.defaults.env = {
    ...env,
    fetch: async (input: RequestInfo | URL, init?: RequestInit) => {
      const request = new Request(input, init);
      const body = await request.json();
      for (const { name, screen, props } of body.events)
        events.push({ name, screen, props, headers: request.headers });
      return Response.json({ isSuccess: true, data: {} });
    },
  };
  onTestFinished(() => {
    api.defaults.env = env;
    api.defaults.baseURL = baseURL;
    vi.unstubAllEnvs();
  });
  return {
    /** 응답을 기다리지 않고 보내므로 `count`개가 닿을 때까지 기다린다. 0이면 나가지 않는지 잠깐 본다 */
    async sent(count: number) {
      if (count > 0)
        await vi.waitFor(() => {
          if (events.length < count)
            throw new Error(`이벤트 ${events.length}/${count}개`);
        });
      // 더 나간 것이 없는지도 본다
      await new Promise((resolve) => setTimeout(resolve, 20));
      return events;
    },
  };
}
