import { describe, expect, it } from "vitest"

import { seasonMentors } from "@/features/scout/helpers/season-mentors"
import type { ListPlayer, Rarity, StatKey } from "@/features/scout/types/player.types"

const rarityOf = (ovr: number): Rarity =>
  ovr >= 90 ? "icon" : ovr >= 75 ? "gold" : ovr >= 65 ? "silver" : "bronze"

/** A list card with only what the mentor pick reads. */
function card(
  login: string,
  ovr: number,
  options: {
    languages?: string[]
    country?: string
    position?: string
    shape?: Partial<Record<StatKey, number>>
  } = {}
): ListPlayer {
  const base = { act: ovr, imp: ovr, com: ovr, rep: ovr, con: ovr, exp: ovr, ...options.shape }
  return {
    login,
    name: login,
    ovr,
    ovrExact: ovr,
    rarity: rarityOf(ovr),
    position: options.position ?? "Frontend",
    country: options.country,
    languages: options.languages ?? ["TypeScript", "JavaScript"],
    stats: Object.fromEntries(
      Object.entries(base).map(([key, value]) => [key, { key, value }])
    ) as ListPlayer["stats"]
  } as unknown as ListPlayer
}

const field = [
  card("near-a", 58, { country: "TR" }),
  card("near-b", 60, { country: "TR" }),
  card("mid-a", 68, { country: "TR" }),
  card("mid-b", 70, { country: "TR" }),
  card("far-a", 80, { country: "TR" }),
  card("far-b", 85, { country: "DE" }),
  card("far-python", 82, { country: "TR", languages: ["Python"] }),
  card("backend", 75, { country: "TR", position: "Backend" })
]

describe("seasonMentors", () => {
  it("suggests up to five people ahead in the same field, the closest language match first", () => {
    const me = card("me", 50, { country: "TR", languages: ["TypeScript", "Go"] })
    const tsGo = card("ts-go", 80, { country: "TR", languages: ["TypeScript", "Go"] })
    const picks = seasonMentors(me, [me, ...field, tsGo]).list
    expect(picks).toHaveLength(5)
    expect(picks[0]?.player.login).toBe("ts-go")
    expect(picks.every((pick) => pick.player.ovr >= me.ovr + 5)).toBe(true)
    expect(picks.map((pick) => pick.player.login)).not.toContain("backend")
  })

  it("leaves the screen out without known languages", () => {
    const me = card("me", 50, { languages: [] })
    expect(seasonMentors(me, [me, ...field]).list).toEqual([])
  })

  it("matches the languages and says which ones are shared", () => {
    const me = card("me", 50, { country: "TR" })
    const picks = seasonMentors(me, [me, ...field]).list
    expect(picks.map((pick) => pick.player.login)).not.toContain("far-python")
    expect(picks[0]?.shared).toEqual(["TypeScript", "JavaScript"])
  })

  it("gives a gold card with a clear gap people strong in that stat, whatever their rating", () => {
    const me = card("me", 78, { shape: { rep: 59 } })
    const strongRep = card("strong-rep", 72, { shape: { rep: 90 } })
    const weakRep = card("weak-rep", 88, { shape: { rep: 60 } })
    const otherRep = card("other-rep", 76, { shape: { rep: 85 } })
    const picks = seasonMentors(me, [me, strongRep, weakRep, otherRep])
    expect(picks.focus).toBe("rep")
    expect(picks.list.map((pick) => pick.player.login).sort()).toEqual(["other-rep", "strong-rep"])
  })

  it("gives an elite gold card, or one without a clear gap, no suggestions", () => {
    const elite = card("elite", 88, { shape: { rep: 60 } })
    const close = card("close", 80, { shape: { rep: 68 } })
    const helpers = [card("a", 70, { shape: { rep: 90 } }), card("b", 72, { shape: { rep: 90 } })]
    expect(seasonMentors(elite, [elite, ...helpers]).list).toEqual([])
    expect(seasonMentors(close, [close, ...helpers]).list).toEqual([])
  })

  it("gives icon cards and gold cards without a gap no mentors", () => {
    const gold = card("gold", 80)
    expect(seasonMentors(gold, [gold, ...field, card("icon", 95)]).list).toEqual([])
  })

  it("lists nobody when fewer than two fit", () => {
    const me = card("me", 50)
    expect(seasonMentors(me, [me, card("only", 60)]).list).toEqual([])
  })

  it("doesn't hand everyone the same mentor among equally good matches", () => {
    const twins = Array.from({ length: 3 }, (_, index) => card(`twin-${index}`, 58))
    const firsts = new Set(
      ["ali", "ayse", "mehmet", "zeynep", "can", "deniz"].map((login) => {
        const me = card(login, 50)
        return seasonMentors(me, [me, ...twins, ...field]).list[0]?.player.login
      })
    )
    expect(firsts.size).toBeGreaterThan(1)
  })
})
