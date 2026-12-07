/**
 * 서버 시각은 타임존 없는 한국 시각 글자(`yyyy-MM-ddTHH:mm:ss`)라 `+09:00`을 붙여 어느 시간대에서 읽어도 같은 때가
 * 되게 한다. 이미 붙어 있으면 그대로 둔다
 */
export function toKstIso(at: string) {
  return /(?:Z|[+-]\d{2}:\d{2})$/i.test(at) ? at : `${at}+09:00`;
}
