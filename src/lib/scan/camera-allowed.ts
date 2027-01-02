// 0-3 카메라 권한 안내는 한 번 허용하면 다시 띄우지 않는다(기능명세 ONB_007 「허용을 마친 사실을 기기에 저장」).
// 권한 상태가 허용 · 거부로 정해져 있으면 그 값을 쓰고, 읽을 수 없거나(permissions API에 camera가 없음) 「매번 묻기」(prompt)일 때
// 이 기록을 본다.
// 저장이 막힌 브라우저는 접근만 해도 던지므로 삼킨다(그때는 늘 0-3을 다시 본다)
const CAMERA_ALLOWED_KEY = "nuti_camera_allowed";

/** 스캐너가 카메라를 연 뒤(권한 허용) 부른다 */
export function rememberCameraAllowed() {
  try {
    localStorage.setItem(CAMERA_ALLOWED_KEY, "1");
  } catch {
    // 위 주석 참고
  }
}

/** 이 기기에서 카메라를 허용한 적이 있는지 */
export function isCameraAllowedBefore(): boolean {
  try {
    return localStorage.getItem(CAMERA_ALLOWED_KEY) === "1";
  } catch {
    return false;
  }
}

/** 거부로 확인되거나(다음에 0-3x · 0-3을 제대로 보이게) 계정을 삭제하면 지운다 */
export function forgetCameraAllowed() {
  try {
    localStorage.removeItem(CAMERA_ALLOWED_KEY);
  } catch {
    // 위 주석 참고
  }
}
