import type { AxiosInstance } from "axios";
import { unwrap } from "@/lib/api/response";
import type { ApiSuccess } from "@/lib/api/types";
import type { Home, HomeDto } from "@/lib/home/types";

/** 홈 한 화면. 조회만 하고 기록하지 않는다 */
export function fetchHome(
  http: AxiosInstance,
  signal?: AbortSignal,
): Promise<Home> {
  return http
    .get<ApiSuccess<HomeDto>>("/home", { signal })
    .then(unwrap)
    .then(({ viewedCount }) => ({ viewedCount }));
}
