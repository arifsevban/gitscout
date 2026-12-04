import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { SCORE_VERSION } from "@/features/scout/constants/scoring.constants"

const store = vi.hoisted(() => new Map<string, unknown>())
const env = vi.hoisted(() => ({ usesSampleData: false }))

vi.mock("@/env.server", () => ({
  get usesSampleData() {
    return env.usesSampleData
  }
}))

const db = vi.hoisted(() => ({
  getListPlayers: vi.fn(),
  getLatestAdditions: vi.fn(),
  getRecentLogins: vi.fn(),
  countRecentPlayers: vi.fn(),
  getRecentProfileViews: vi.fn(),
  getWeeklyTrends: vi.fn(),
  getRankBaseline: vi.fn(),
  mergeListPlayers: vi.fn()
}))

vi.mock("@vercel/functions", () => ({
  getCache: () => ({
    get: (key: string) => Promise.resolve(store.get(key)),
    set: (key: string, value: unknown) => {
      store.set(key, value)
      return Promise.resolve()
    }
  })
}))

vi.mock("@/features/scout/api/player-store", () => db)
vi.mock("@/features/scout/api/player-activity-store", () => db)

/** A fresh module: what a new deployment or a cold server starts with. */
async function freshListCache() {
  vi.resetModules()
  return import("@/features/scout/api/list-cache")
}

describe("cachedList", () => {
  beforeEach(() => {
    store.clear()
    env.usesSampleData = false
    vi.clearAllMocks()
    vi.spyOn(console, "error").mockImplementation(() => {})
    db.getListPlayers.mockResolvedValue({ players: [], changedAt: {} })
    db.getLatestAdditions.mockResolvedValue([])
    db.getRecentLogins.mockResolvedValue([])
    db.countRecentPlayers.mockResolvedValue(0)
    db.getRecentProfileViews.mockResolvedValue({})
  })

  afterEach(() => {
    vi.doUnmock("@/features/scout/constants/scoring.constants")
  })

  it("starts a new server from the shared copy", async () => {
    await (await freshListCache()).cachedList()
    await (await freshListCache()).cachedList()
    expect(db.getListPlayers).toHaveBeenCalledTimes(1)
    expect([...store.keys()]).toEqual([`list:${SCORE_VERSION}.1`])
  })

  it("reads everything again when the shared copy is unreadable", async () => {
    store.set(`list:${SCORE_VERSION}.1`, "not a stored list")
    await expect((await freshListCache()).cachedList()).resolves.toMatchObject({ players: [] })
    expect(db.getListPlayers).toHaveBeenCalledTimes(1)
  })

  it("ignores a copy stored under another score version", async () => {
    await (await freshListCache()).cachedList()
    vi.doMock("@/features/scout/constants/scoring.constants", async (importOriginal) => ({
      ...(await importOriginal<object>()),
      SCORE_VERSION: SCORE_VERSION + 1
    }))
    await (await freshListCache()).cachedList()
    expect(db.getListPlayers).toHaveBeenCalledTimes(2)
    expect(store.has(`list:${SCORE_VERSION + 1}.1`)).toBe(true)
  })

  it("keeps sample lists out of the shared copy", async () => {
    env.usesSampleData = true
    store.set(`list:${SCORE_VERSION}.1`, "a copy a real deployment stored")
    const cache = await freshListCache()
    await cache.cachedList()
    await cache.cachedList()
    expect(db.getListPlayers).toHaveBeenCalledTimes(1)
    expect(store.get(`list:${SCORE_VERSION}.1`)).toBe("a copy a real deployment stored")
    expect(store.size).toBe(1)
  })
})
