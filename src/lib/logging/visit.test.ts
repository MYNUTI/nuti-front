import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  forgetOnboardingCompleted,
  rememberFirstRun,
} from "@/lib/onboarding/storage";
import { stubDocumentCookie, stubLocalStorage } from "@/test/browser";

const logEvent = vi.hoisted(() => vi.fn());
vi.mock("@/lib/logging/track", () => ({ logEvent }));

const { countScan, forgetVisit, leaveVisit, scanContext, trackVisit } =
  await import("./visit");

const MIN = 60_000;
const at = (kst: string) => new Date(`2026-12-26T${kst}:00+09:00`).getTime();
const names = () => logEvent.mock.calls.map(([name]) => name);
const sent = (name: string) =>
  logEvent.mock.calls.filter(([n]) => n === name).map(([, options]) => options);

/** 세션 쿠키는 30분 뒤 브라우저가 지운다. 흉내 낸 쿠키는 만료가 없어 직접 지운다 */
function expireSession() {
  document.cookie = "nuti_session_id=; Path=/; Max-Age=0";
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(at("12:00"));
  stubLocalStorage();
  stubDocumentCookie();
  Object.assign(document, { referrer: "" });
  vi.stubGlobal("window", { location: { search: "", hostname: "nuti.test" } });
  forgetVisit();
  forgetOnboardingCompleted();
  logEvent.mockClear();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("trackVisit", () => {
  it("처음 온 기기는 first_visit을 한 번만 보낸다", () => {
    trackVisit("/intro");
    trackVisit("/intro/by-goal");
    expect(logEvent.mock.calls).toEqual([
      ["first_visit", { screen: "0-4", props: { source: "direct" } }],
    ]);
  });

  it("기록이 생기기 전부터 쓰던 기기(목표 있음)는 첫 방문으로 세지 않는다", () => {
    stubDocumentCookie({ nuti_goal: "WEIGHT_LOSS" });
    trackVisit("/home");
    expect(logEvent).not.toHaveBeenCalled();
  });

  it("세션이 바뀌면 지난 방문을 그때의 세션 · 시각으로 끝내고 재방문을 보낸다", () => {
    const first = trackVisit("/home")!;
    vi.setSystemTime(at("12:05"));
    trackVisit("/product/123");
    vi.setSystemTime(at("12:07"));
    leaveVisit();
    logEvent.mockClear();

    expireSession();
    vi.setSystemTime(at("00:10") + 24 * 60 * MIN);
    trackVisit("/home");
    const ended = {
      sessionId: first.sessionId,
      occurredAt: new Date(at("12:07")),
    };
    expect(logEvent.mock.calls).toEqual([
      [
        "session_end",
        {
          screen: "3-2",
          props: { last_screen: "3-2", duration_ms: 7 * MIN },
          ...ended,
        },
      ],
      ["session_scan_count", { props: { count: 0 }, ...ended }],
      [
        "app_return_open",
        { screen: "2-1", props: { days_since_last: 1, hour_of_day: 0 } },
      ],
    ]);
  });

  it("session_scan_count는 첫 방문의 스캔 수만 한 번 보낸다", () => {
    trackVisit("/scan");
    countScan(true);
    countScan(false);
    expireSession();
    trackVisit("/home");
    countScan(true);
    expireSession();
    trackVisit("/home");
    expect(sent("session_scan_count").map(({ props }) => props.count)).toEqual([
      2,
    ]);
    expect(sent("session_end")).toHaveLength(2);
  });

  it("익명 ID가 바뀌어도(로그아웃) 같은 방문이다", () => {
    trackVisit("/my");
    document.cookie = "nuti_anonymous_id=other; Path=/";
    trackVisit("/home");
    expect(names()).toEqual(["first_visit"]);
  });

  it("세션이 끝난 뒤 화면을 가리면 새 방문을 열지 않는다", () => {
    trackVisit("/home");
    expireSession();
    leaveVisit();
    expect(names()).toEqual(["first_visit"]);
  });

  it.each(["{}", "null", "깨진 값"])(
    "저장된 기록이 깨졌으면(%s) 없는 것으로 보고 새로 시작한다",
    (raw) => {
      localStorage.setItem("nuti_visit", raw);
      trackVisit("/home");
      expect(names()).toEqual(["first_visit"]);
      trackVisit("/my");
      expect(names()).toEqual(["first_visit"]);
    },
  );

  it("쿠키가 막혀 있으면 아무것도 보내지 않는다", () => {
    vi.stubGlobal("document", {
      get cookie() {
        return "";
      },
      set cookie(_: string) {},
    });
    expect(trackVisit("/home")).toBeNull();
    expect(logEvent).not.toHaveBeenCalled();
  });
});

describe("countScan", () => {
  it.each([
    [60_000, 1],
    [60_001, 0],
  ])("첫 결과 %i ms 뒤 두 번째 스캔이면 aha_second_scan %i번", (gap, count) => {
    trackVisit("/scan");
    expect(countScan(true)).toBe(1);
    vi.setSystemTime(Date.now() + gap);
    expect(countScan(false)).toBe(2);
    countScan(true);
    expect(sent("aha_second_scan")).toHaveLength(count);
  });

  it("데이터에 없는 스캔은 첫 결과로 보지 않는다", () => {
    trackVisit("/scan");
    countScan(false);
    countScan(true);
    expect(sent("aha_second_scan")).toHaveLength(0);
    countScan(true);
    expect(sent("aha_second_scan")).toHaveLength(1);
  });

  it("전부터 쓰던 기기는 aha_second_scan을 보내지 않는다", () => {
    stubDocumentCookie({ nuti_goal: "WEIGHT_LOSS" });
    countScan(true);
    countScan(true);
    expect(sent("aha_second_scan")).toHaveLength(0);
  });
});

describe("scanContext", () => {
  it.each([
    ["12:00", false, false, "unknown"],
    ["12:00", true, false, "store"],
    ["23:00", true, false, "unknown"],
    ["23:00", false, true, "home"],
    ["09:59", false, true, "home"],
    ["21:59", true, false, "store"],
    ["12:00", false, true, "unknown"],
    ["12:00", true, true, "unknown"],
  ])(
    "%s · 연속 %s · 첫 실행 직후 %s → %s",
    (time, repeat, started, context) => {
      vi.setSystemTime(at(time));
      if (started) rememberFirstRun();
      expect(scanContext(at(time), repeat ? at(time) - MIN : undefined)).toBe(
        context,
      );
    },
  );
});
