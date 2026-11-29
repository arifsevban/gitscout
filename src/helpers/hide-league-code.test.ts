import { describe, expect, it } from "vitest"

import { hideLeagueCode } from "@/helpers/hide-league-code"

describe("hideLeagueCode", () => {
  it("replaces the code and leaves other pages alone", () => {
    expect(hideLeagueCode({ url: "https://gitscout.io/tr/league/abcdefgh23?x=1" }).url).toBe(
      "https://gitscout.io/tr/league/[code]?x=1"
    )
    expect(hideLeagueCode({ url: "https://gitscout.io/league" }).url).toBe(
      "https://gitscout.io/league"
    )
    expect(hideLeagueCode({ url: "https://gitscout.io/u/octocat" }).url).toBe(
      "https://gitscout.io/u/octocat"
    )
  })
})
