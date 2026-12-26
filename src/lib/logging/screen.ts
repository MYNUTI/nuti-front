// 위에서부터 처음 맞는 줄을 쓴다. 한 주소에서 상태로 바뀌는 화면(0-3 · 3-1, 2-3 · 2-4, 기록 탭 셋)은 대표 하나로 적는다
const SCREENS: [RegExp, string][] = [
  [/^\/home$/, "2-1"],
  [/^\/scan$/, "3-1"],
  [/^\/search$/, "2-3"],
  [/^\/ranking(\/|$)/, "2-2"],
  [/^\/product\/[^/]+\/better(\/|$)/, "3-4"],
  [/^\/product\/[^/]+$/, "3-2"],
  [/^\/compare$/, "3-5"],
  [/^\/history$/, "4-1"],
  [/^\/contribute\/label\/failed$/, "3-7x"],
  [/^\/contribute\/label$/, "3-7"],
  [/^\/contribute\/check$/, "3-8"],
  [/^\/contribute\/score$/, "3-9"],
  [/^\/contribute\//, "3-6"],
  [/^\/intro$/, "0-4"],
  [/^\/intro\/by-goal$/, "0-4b"],
  [/^\/intro\/goal$/, "1-5"],
  [/^\/my$/, "5-1"],
  [/^\/my\/goal$/, "5-2"],
  [/^\/my\/body$/, "5-7"],
  [/^\/my\/analytics$/, "5-11"],
  [/^\/grade-guide$/, "5-4"],
  [/^\/settings$/, "5-5"],
  [/^\/settings\/consent$/, "5-5b"],
  [/^\/settings\/delete-account$/, "5-5"],
  [/^\/login$/, "5-6a"],
  [/^\/login\/agree$/, "5-6"],
  [/^\/login\/done$/, "5-6b"],
  [/^\/login\/goal$/, "5-6c"],
  [/^\/terms$/, "5-9"],
  [/^\/privacy$/, "5-10"],
];

/** 주소의 화면 코드. 화면이 아닌 주소(로그인 콜백 등)면 undefined */
export function screenOf(pathname: string): string | undefined {
  return SCREENS.find(([path]) => path.test(pathname))?.[1];
}
