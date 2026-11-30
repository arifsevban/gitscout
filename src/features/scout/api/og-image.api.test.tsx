import { http, HttpResponse } from "msw"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { renderOgPng } from "@/lib/og-image"

import {
  duelOgResponse,
  loadAvatar,
  playerOgResponse,
  topOgResponse
} from "@/features/scout/api/og-image.api"
import { getScoredPlayer } from "@/features/scout/api/player-store"
import { findTop } from "@/features/scout/api/players.functions"
import { ogVersion, weekStamp } from "@/features/scout/helpers/og-version"
import type { ScoredPlayer, Top } from "@/features/scout/types/player.types"
import { server } from "@/test/server"

vi.mock("@/features/scout/api/player-store", () => ({
  getScoredPlayer: vi.fn()
}))

vi.mock("@/features/scout/api/players.functions", () => ({
  findTop: vi.fn()
}))

vi.mock("@/lib/og-image", () => ({
  OG_FONT_FAMILY: "JetBrains Mono",
  OG_SIZE: { width: 1200, height: 630 },
  renderOgPng: vi.fn()
}))

const stat = (key: string, value: number) => ({
  key,
  value,
  raw: value,
  summary: { key },
  parts: []
})

function makeScoredPlayer(login: string, fetchedAt: string): ScoredPlayer {
  return {
    login,
    name: login,
    avatarUrl: "https://avatars.githubusercontent.com/u/1?v=4",
    club: null,
    position: "Backend",
    positionBreakdown: { repoCount: 1, pythonAsData: false, roles: [], languages: [] },
    topRepos: [],
    ovr: 85,
    ovrExact: 85,
    rarity: "gold",
    title: { stat: "act", rarity: "gold", variant: 0 },
    archetype: { rarity: "gold", strengths: ["act"], growth: [] },
    stats: {
      act: stat("act", 85),
      imp: stat("imp", 85),
      com: stat("com", 85),
      rep: stat("rep", 85),
      con: stat("con", 85),
      exp: stat("exp", 85)
    },
    year: { commits: 200, prs: 20, reviews: 10, issues: 5, activeDays: 100, longestStreak: 14 },
    career: { followers: 100, stars: 500, contributions: 1000 },
    badges: [],
    fetchedAt
  } as unknown as ScoredPlayer
}

describe("loadAvatar", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(console, "error").mockImplementation(() => {})
  })

  it("resizes the avatar query param and returns a base64 data URI", async () => {
    let seenSize: string | null = null
    server.use(
      http.get("https://avatars.githubusercontent.com/u/1", ({ request }) => {
        seenSize = new URL(request.url).searchParams.get("s")
        return new HttpResponse(new Uint8Array([65, 66]), {
          status: 200,
          headers: { "Content-Type": "image/webp" }
        })
      })
    )

    const result = await loadAvatar("https://avatars.githubusercontent.com/u/1?v=4", 160)

    expect(seenSize).toBe("160")
    expect(result).toBe("data:image/webp;base64,QUI=")
  })

  it("returns null on failed responses, oversized payloads, or invalid URLs", async () => {
    server.use(
      http.get(
        "https://avatars.githubusercontent.com/u/fail",
        () => new HttpResponse(null, { status: 404 })
      ),
      http.get(
        "https://avatars.githubusercontent.com/u/big-header",
        () =>
          new HttpResponse(new Uint8Array([1]), {
            status: 200,
            headers: { "Content-Length": String(2 * 1024 * 1024) }
          })
      ),
      http.get(
        "https://avatars.githubusercontent.com/u/big-body",
        () => new HttpResponse(new Uint8Array(1024 * 1024 + 1), { status: 200 })
      )
    )

    expect(await loadAvatar("https://avatars.githubusercontent.com/u/fail")).toBeNull()
    expect(await loadAvatar("https://avatars.githubusercontent.com/u/big-header")).toBeNull()
    expect(await loadAvatar("https://avatars.githubusercontent.com/u/big-body")).toBeNull()
    expect(await loadAvatar("not-a-valid-url")).toBeNull()
  })
})

describe("OG image responses", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(renderOgPng).mockResolvedValue(new Uint8Array([1, 2, 3, 4]))
    server.use(
      http.get(
        "https://avatars.githubusercontent.com/*",
        () =>
          new HttpResponse(new Uint8Array([1, 2]), {
            status: 200,
            headers: { "Content-Type": "image/png" }
          })
      )
    )
  })

  it("handles 404, 308 canonical redirect, and 200 PNG in playerOgResponse", async () => {
    expect(
      (await playerOgResponse("bad--name", new URL("https://gitscout.io/og/bad--name"))).status
    ).toBe(404)

    vi.mocked(getScoredPlayer).mockResolvedValue(null)
    expect((await playerOgResponse("ghost", new URL("https://gitscout.io/og/ghost"))).status).toBe(
      404
    )

    const fetchedAt = "2026-11-29T00:00:00Z"
    const version = ogVersion(Date.parse(fetchedAt))
    vi.mocked(getScoredPlayer).mockResolvedValue(makeScoredPlayer("Octocat", fetchedAt))

    const redirect = await playerOgResponse(
      "octocat",
      new URL("https://gitscout.io/og/octocat?v=stale")
    )
    expect(redirect.status).toBe(308)
    expect(redirect.headers.get("Location")).toBe(`/og/Octocat?v=${version}`)

    const ok = await playerOgResponse(
      "Octocat",
      new URL(`https://gitscout.io/og/Octocat?v=${version}`)
    )
    expect(ok.status).toBe(200)
    expect(ok.headers.get("Content-Type")).toBe("image/png")
    expect(ok.headers.get("X-Image-Size")).toBe("1200x630")
  })

  it("handles 404, combined version redirect, and 200 PNG in duelOgResponse", async () => {
    vi.mocked(getScoredPlayer).mockResolvedValue(null)
    expect((await duelOgResponse("a", "b", new URL("https://gitscout.io/og/vs/a/b"))).status).toBe(
      404
    )

    const leftAt = "2026-11-20T00:00:00Z"
    const rightAt = "2026-11-29T00:00:00Z"
    const version = ogVersion(Date.parse(leftAt), Date.parse(rightAt))
    vi.mocked(getScoredPlayer)
      .mockResolvedValueOnce(makeScoredPlayer("Ada", leftAt))
      .mockResolvedValueOnce(makeScoredPlayer("Linus", rightAt))

    const redirect = await duelOgResponse(
      "ada",
      "linus",
      new URL("https://gitscout.io/og/vs/ada/linus")
    )
    expect(redirect.status).toBe(308)
    expect(redirect.headers.get("Location")).toBe(`/og/vs/Ada/Linus?v=${version}`)

    vi.mocked(getScoredPlayer)
      .mockResolvedValueOnce(makeScoredPlayer("Ada", leftAt))
      .mockResolvedValueOnce(makeScoredPlayer("Linus", rightAt))

    const ok = await duelOgResponse(
      "Ada",
      "Linus",
      new URL(`https://gitscout.io/og/vs/Ada/Linus?v=${version}`)
    )
    expect(ok.status).toBe(200)
    expect(ok.headers.get("X-Image-Size")).toBe("1200x630")
  })

  it("handles 404, slug/version redirect, and 200 PNG in topOgResponse", async () => {
    vi.mocked(findTop).mockResolvedValue(null)
    expect(
      (await topOgResponse("unknown", new URL("https://gitscout.io/og/top/unknown"))).status
    ).toBe(404)

    const version = ogVersion(weekStamp())
    vi.mocked(findTop).mockResolvedValue({
      country: "TR",
      slug: "turkey",
      unlocked: true,
      min: 25,
      total: 42,
      rarityCounts: { icon: 1, gold: 10, silver: 15, bronze: 16 },
      topPosition: "Frontend",
      players: [makeScoredPlayer("Octocat", "2026-11-29T00:00:00Z")]
    } as unknown as Top)

    const redirect = await topOgResponse("TURKEY", new URL("https://gitscout.io/og/top/TURKEY"))
    expect(redirect.status).toBe(308)
    expect(redirect.headers.get("Location")).toBe(`/og/top/turkey?v=${version}`)

    const ok = await topOgResponse(
      "turkey",
      new URL(`https://gitscout.io/og/top/turkey?v=${version}`)
    )
    expect(ok.status).toBe(200)
    expect(ok.headers.get("X-Image-Size")).toBe("1200x630")
  })
})
