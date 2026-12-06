import { describe, expect, it } from "vitest"

import { liveRisers } from "@/features/scout/helpers/live-risers"
import type { ListPlayer } from "@/features/scout/types/player.types"

const player = (login: string, ovr: number) => ({ login, ovr }) as ListPlayer

describe("liveRisers", () => {
  it("lists cards rated higher than in the snapshot, biggest gain first", () => {
    const players = [player("Ada", 79), player("bob", 72), player("cem", 60), player("dan", 64)]
    const result = liveRisers(players, { ada: 78, bob: 70, cem: 61, dan: 62 })
    expect(result.map((entry) => [entry.player.login, entry.before, entry.after])).toEqual([
      ["bob", 70, 72],
      ["dan", 62, 64],
      ["Ada", 78, 79]
    ])
  })

  it("leaves out cards the snapshot does not have", () => {
    expect(liveRisers([player("new", 80)], {})).toEqual([])
  })
})
