import axios from "axios";
import { describe, expect, it } from "vitest";
import { fetchHome } from "@/lib/home/api";
import { mockAdapter, success } from "@/test/http";

describe("fetchHome", () => {
  it("GET /home에서 홈이 쓰는 최근 본 제품 수만 화면 모델로 돌려준다", async () => {
    const mock = mockAdapter(() =>
      success({
        viewedCount: 3,
        requestCount: 1,
        majors: [{ code: "01", name: "다이어트·단백질", chips: [] }],
        sellers: [],
      }),
    );
    const http = axios.create({ adapter: mock.adapter });
    await expect(fetchHome(http)).resolves.toEqual({ viewedCount: 3 });
    expect(mock.requests[0]).toMatchObject({ method: "get", url: "/home" });
  });
});
