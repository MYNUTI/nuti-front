import type { AxiosInstance } from "axios";
import { unwrap } from "@/lib/api/response";
import type { ApiSuccess } from "@/lib/api/types";
import { toBodyProfileRequest, toBodyProfileState } from "@/lib/body/mapper";
import type { BodyProfileDto, BodySaveInput } from "@/lib/body/types";

/** 로그인 + 몸 정보 동의 전용(401 · 403 `BODY_CONSENT_REQUIRED`) */
export function fetchBodyProfile(http: AxiosInstance, signal?: AbortSignal) {
  return http
    .get<ApiSuccess<BodyProfileDto>>("/me/body-profile", { signal })
    .then(unwrap)
    .then(toBodyProfileState);
}

/** 저장 뒤 결과 · 검색 · 랭킹 등은 저장한 칼로리 구간으로 계산된다 */
export function putBodyProfile(http: AxiosInstance, input: BodySaveInput) {
  return http
    .put<ApiSuccess<BodyProfileDto>>(
      "/me/body-profile",
      toBodyProfileRequest(input),
    )
    .then(unwrap)
    .then(toBodyProfileState);
}
