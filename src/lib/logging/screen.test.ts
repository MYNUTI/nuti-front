import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { screenOf } from "./screen";

// 화면이 아니라 다른 곳으로 보내기만 하는 주소
const NOT_SCREENS = ["/", "/login/callback"];

const paths = readdirSync("src/app", { recursive: true, encoding: "utf8" })
  .filter((file) => file === "page.tsx" || file.endsWith("/page.tsx"))
  .map(
    (file) =>
      `/${file
        .split("/")
        .slice(0, -1)
        .filter((part) => !part.startsWith("("))
        .map((part) => part.replace(/^\[.+\]$/, "1"))
        .join("/")}`,
  );

describe("screenOf", () => {
  it("모든 화면 주소에 코드가 있다", () => {
    expect(paths.filter((path) => !screenOf(path)).sort()).toEqual(NOT_SCREENS);
  });

  it.each([
    ["/product/12", "3-2"],
    ["/product/12/better/pick", "3-4"],
    ["/ranking/0103", "2-2"],
    ["/contribute/label/failed", "3-7x"],
    ["/contribute/request", "3-6"],
  ])("%s → %s", (path, screen) => expect(screenOf(path)).toBe(screen));
});
