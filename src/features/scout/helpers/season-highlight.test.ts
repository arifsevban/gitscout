import { describe, expect, it } from "vitest"

import { seasonFieldRank, seasonRival } from "@/features/scout/helpers/season-highlight"
import type { ListPlayer } from "@/features/scout/types/player.types"

const card = (login: string, ovr: number, country?: string, position = "Frontend") =>
  ({ login, ovr, ovrExact: ovr, country, position }) as unknown as ListPlayer

describe("seasonFieldRank", () => {
  // 30 Turkish Frontend developers rated 60-89, so the country has enough of them to rank in.
  const turkish = Array.from({ length: 30 }, (_, index) => card(`tr${index}`, 60 + index, "TR"))

  it("ranks among the field's developers in the player's country, ties sharing a place", () => {
    const me = card("me", 85, "TR")
    const all = [...turkish, me, card("us", 99, "US"), card("be", 95, "TR", "Backend")]
    expect(seasonFieldRank(me, all)).toEqual({
      position: "Frontend",
      rank: 5,
      total: 31,
      country: "TR"
    })
  })

  it("falls back to the whole field when the country has too few developers in it", () => {
    const me = card("me", 85, "IS")
    const all = [...turkish, me, card("is2", 70, "IS")]
    expect(seasonFieldRank(me, all)).toEqual({
      position: "Frontend",
      rank: 5,
      total: 32,
      country: null
    })
  })

  it("ranks without a country among the whole field", () => {
    const me = card("me", 85)
    expect(seasonFieldRank(me, [...turkish, me])).toMatchObject({ country: null, total: 31 })
  })
})

describe("seasonRival", () => {
  const me = card("me", 80, "TR")
  const all = [me, card("trClose", 76, "TR"), card("usCloser", 80.5, "US"), card("de", 79, "DE")]

  it("picks a rival in Türkiye on a Turkish page for a player there", () => {
    expect(seasonRival(me, all, "tr")).toEqual({ player: all[1], local: true })
  })

  it("picks among everyone on an English page", () => {
    expect(seasonRival(me, all, "en")).toMatchObject({ local: false })
    expect(seasonRival(me, all, "en")?.player.login).not.toBe("trClose")
  })

  it("keeps the global pick for players outside Türkiye, whatever the language", () => {
    const de = card("de2", 79, "DE")
    expect(seasonRival(de, [...all, de], "tr")).toMatchObject({ local: false })
  })

  it("falls back to everyone when Türkiye has nobody else in the field", () => {
    const lonely = card("lonely", 70, "TR", "Data")
    const other = card("dataUs", 71, "US", "Data")
    expect(seasonRival(lonely, [lonely, other], "tr")).toEqual({ player: other, local: false })
  })
})
