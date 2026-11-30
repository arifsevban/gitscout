import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { cachedImage, drawnCard } from "@/features/scout/api/image-cache"
import type { ListPlayer } from "@/features/scout/types/player.types"

const store = vi.hoisted(() => new Map<string, unknown>())
const design = vi.hoisted(() => ({ version: 1 }))

vi.mock("@vercel/functions", () => ({
  getCache: () => ({
    get: (key: string) => Promise.resolve(store.get(key)),
    set: (key: string, value: unknown) => {
      store.set(key, value)
      return Promise.resolve()
    }
  })
}))

vi.mock("@/features/scout/helpers/og-version", () => ({
  get OG_DESIGN_VERSION() {
    return design.version
  }
}))

const PNG = new Uint8Array([137, 80, 78, 71, 0, 255])
const SOURCE = { name: "player", locale: "en" as const, data: { login: "octocat" } }

const draws = (complete = true) => vi.fn(() => Promise.resolve({ png: PNG, complete }))

describe("cachedImage", () => {
  beforeEach(() => {
    store.clear()
    design.version = 1
    vi.stubEnv("DEV", false)
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it("draws once and then serves the stored bytes", async () => {
    const draw = draws()
    expect((await cachedImage(SOURCE, draw)).hit).toBe(false)
    const second = await cachedImage(SOURCE, draw)
    expect(second.hit).toBe(true)
    expect([...second.png]).toEqual([...PNG])
    expect(draw).toHaveBeenCalledTimes(1)
  })

  it("draws again for another language, picture, data or design", async () => {
    const draw = draws()
    await cachedImage(SOURCE, draw)
    await cachedImage({ ...SOURCE, locale: "tr" }, draw)
    await cachedImage({ ...SOURCE, name: "badge-full" }, draw)
    await cachedImage({ ...SOURCE, data: { login: "torvalds" } }, draw)
    design.version = 2
    await cachedImage(SOURCE, draw)
    expect(draw).toHaveBeenCalledTimes(5)
  })

  it("does not keep a picture with a missing avatar", async () => {
    const draw = draws(false)
    await cachedImage(SOURCE, draw)
    expect((await cachedImage(SOURCE, draw)).hit).toBe(false)
    expect(draw).toHaveBeenCalledTimes(2)
  })

  it("always draws in development", async () => {
    vi.stubEnv("DEV", true)
    const draw = draws()
    await cachedImage(SOURCE, draw)
    await cachedImage(SOURCE, draw)
    expect(draw).toHaveBeenCalledTimes(2)
  })
})

describe("drawnCard", () => {
  const player = {
    login: "octocat",
    name: "Octocat",
    avatarUrl: "https://avatars.githubusercontent.com/u/1",
    title: { stat: "act", rarity: "gold", variant: 0 },
    stats: { act: { key: "act", value: 85 }, imp: { key: "imp", value: 70 } },
    fetchedAt: "2026-11-29T00:00:00Z"
  } as unknown as ListPlayer

  it("ignores what the picture does not show", () => {
    const today = { ...player, birthdayToday: true, country: "TR" } as ListPlayer
    expect(drawnCard(today)).toEqual(drawnCard(player))
  })

  it("follows the refresh time, verification and stat values", () => {
    const base = JSON.stringify(drawnCard(player))
    const changes: ListPlayer[] = [
      { ...player, fetchedAt: "2026-12-06T00:00:00Z" },
      { ...player, verified: true },
      { ...player, stats: { ...player.stats, act: { key: "act", value: 86 } } }
    ]
    for (const changed of changes) expect(JSON.stringify(drawnCard(changed))).not.toBe(base)
  })
})
