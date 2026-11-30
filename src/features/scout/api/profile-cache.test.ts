import { beforeEach, describe, expect, it, vi } from "vitest"

import { getCacheableProfiles, getProfile } from "@/features/scout/api/player-store"
import type { Profile } from "@/features/scout/api/player-store"
import type { ListPlayer, ScoredPlayer } from "@/features/scout/types/player.types"

vi.mock("@/features/scout/api/player-store", () => ({
  getCacheableProfiles: vi.fn(),
  getProfile: vi.fn()
}))
vi.mock("@/env.server", () => ({ serverEnv: {}, usesSampleData: false }))
vi.mock("@/lib/shared-cache", () => ({
  readShared: vi.fn(async () => null),
  writeShared: vi.fn(async () => {})
}))

const profile = (login: string, name: string): Profile => ({
  player: { login, name, ovr: 80 } as ScoredPlayer,
  dreamTeam: [],
  seasons: []
})

const player = (login: string, extra: Partial<ListPlayer> = {}) =>
  ({ login, ...extra }) as ListPlayer

const list = (extra: Partial<{ fullAt: number; changedAt: Record<string, number> }> = {}) => ({
  fullAt: 0,
  players: [player("Ada", { claimedCountry: "TR", verified: true })],
  changedAt: {},
  ...extra
})

describe("cachedProfile", () => {
  beforeEach(() => {
    vi.resetModules()
    vi.clearAllMocks()
    vi.mocked(getCacheableProfiles).mockResolvedValue({
      profiles: { ada: profile("Ada", "kept") },
      complete: true
    })
    vi.mocked(getProfile).mockResolvedValue(profile("Ada", "live"))
  })

  const load = async () => (await import("@/features/scout/api/profile-cache")).cachedProfile

  it("answers repeat visits from the group", async () => {
    const cachedProfile = await load()
    await cachedProfile("ada", list())

    expect((await cachedProfile("ADA", list()))?.player.name).toBe("kept")
    expect(getCacheableProfiles).toHaveBeenCalledTimes(1)
    expect(getProfile).not.toHaveBeenCalled()
  })

  it("reads a player that changed after the group was read", async () => {
    const cachedProfile = await load()
    const result = await cachedProfile("ada", list({ changedAt: { ada: Date.now() } }))

    expect(result?.player.name).toBe("live")
  })

  it("reads a player the group leaves out", async () => {
    vi.mocked(getCacheableProfiles).mockResolvedValue({ profiles: {}, complete: true })
    const cachedProfile = await load()

    expect((await cachedProfile("ada", list()))?.player.name).toBe("live")
  })

  it("asks the database about an unknown login", async () => {
    vi.mocked(getProfile).mockResolvedValue(null)
    const cachedProfile = await load()

    expect(await cachedProfile("nobody", list())).toBeNull()
    expect(getCacheableProfiles).not.toHaveBeenCalled()
  })

  it("takes country and verification from a newer list", async () => {
    const cachedProfile = await load()
    const result = await cachedProfile("ada", list({ fullAt: Date.now() + 60_000 }))

    expect(result?.player).toMatchObject({ name: "kept", claimedCountry: "TR", verified: true })
  })
})
