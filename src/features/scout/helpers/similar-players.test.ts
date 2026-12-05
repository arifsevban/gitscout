import { describe, expect, it } from "vitest"

import {
  similarCreators,
  similarPlayers,
  similarPlayersFrom
} from "@/features/scout/helpers/similar-players"
import type { ListPlayer } from "@/features/scout/types/player.types"

const player = (login: string, position: ListPlayer["position"], ovrExact: number) =>
  ({ login, position, ovrExact }) as ListPlayer

// Sorted by OVR like the cached leaderboard.
const players = [
  player("a", "Backend", 95),
  player("b", "Frontend", 90),
  player("d", "Backend", 86),
  player("me", "Backend", 85),
  player("c", "Backend", 84),
  player("e", "Backend", 70),
  player("f", "Backend", 60)
]

describe("similarPlayers", () => {
  it("returns the same position, closest OVR first, without the player", () => {
    const me = { login: "me", position: "Backend" as const, ovrExact: 85 }
    expect(similarPlayers(me, players).map((entry) => entry.login)).toEqual(["d", "c", "a", "e"])
  })

  it("breaks ties by leaderboard order", () => {
    const me = { login: "ME", position: "Backend" as const, ovrExact: 85 }
    expect(similarPlayers(me, players, 2).map((entry) => entry.login)).toEqual(["d", "c"])
  })
})

describe("similarPlayersFrom", () => {
  const withCountry = (login: string, ovrExact: number, country?: string) =>
    ({ login, position: "Backend", ovrExact, claimedCountry: country }) as ListPlayer
  const field = [
    withCountry("a", 95, "TR"),
    withCountry("d", 86),
    withCountry("me", 85, "TR"),
    withCountry("c", 84),
    withCountry("e", 70, "TR"),
    withCountry("f", 60)
  ]
  const me = { login: "me", position: "Backend" as const, ovrExact: 85 }

  it("puts the country first and fills the rest from everyone", () => {
    expect(similarPlayersFrom(me, field, "TR").map((entry) => entry.login)).toEqual([
      "a",
      "e",
      "d",
      "c"
    ])
  })

  it("keeps only the country when it has enough", () => {
    expect(similarPlayersFrom(me, field, "TR", 2).map((entry) => entry.login)).toEqual(["a", "e"])
  })
})

describe("similarCreators", () => {
  const field = [
    player("mitchellh", "Systems", 95),
    player("someone", "Backend", 92),
    player("taylorotwell", "Backend", 93),
    player("torvalds", "Systems", 91),
    player("evanw", "Frontend", 82),
    player("robpike", "Backend", 75)
  ]

  it("pits a creator against the creators closest in score, whatever their position", () => {
    const me = { login: "Torvalds", ovrExact: 91 }
    expect(similarCreators(me, field, 3).map((entry) => entry.login)).toEqual([
      "taylorotwell",
      "mitchellh",
      "evanw"
    ])
  })

  it("is empty for anyone outside the Hall of Fame", () => {
    expect(similarCreators({ login: "someone", ovrExact: 92 }, field)).toEqual([])
  })
})
