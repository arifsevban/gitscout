import { notFound } from "@tanstack/react-router"
import { createServerFn, createServerOnlyFn } from "@tanstack/react-start"
import { setResponseHeader } from "@tanstack/react-start/server"
import { z } from "zod"

import { LEAGUE_LIMITS } from "@/constants/league.constants"

import { getCurrentViewer } from "@/lib/auth.functions"

import { fetchCalendars } from "@/features/scout/api/get-github-data.api"
import {
  claimStaleMonths,
  getLeagueRow,
  getLeaguesOf,
  getMonthPoints,
  insertLeague,
  insertLeagueMember,
  removeLeague,
  removeLeagueMember,
  saveMonthPoints
} from "@/features/scout/api/league-store"
import type { LeagueRow } from "@/features/scout/api/league-store"
import { findListPlayers } from "@/features/scout/api/player-list.functions"
import { requireViewer } from "@/features/scout/api/viewer-guard"
import { createKeyedCache } from "@/features/scout/helpers/keyed-cache"
import {
  champions,
  daysLeft,
  monthEnd,
  monthPoints,
  monthStart,
  rankMembers
} from "@/features/scout/helpers/league-month"
import { createLeagueSchema, leagueCodeSchema } from "@/features/scout/schemas/league.schema"
import type { League, MyLeague } from "@/features/scout/types/league.types"

type Member = LeagueRow["members"][number]

const DAY_MS = 24 * 60 * 60_000

const codeInput = z.object({ code: z.string() })

/** A month's points for these members, asking GitHub only for the stale ones. Old points beat none. */
const loadPoints = createServerOnlyFn(
  async (members: Member[], month: string, now: Date): Promise<Map<number, number>> => {
    const ids = members.map((member) => member.githubId)
    const end = monthEnd(month)
    // Late contributions still count for a day after the month; what is fetched then is final.
    const finalAfter = end <= now ? new Date(end.getTime() + DAY_MS) : null
    const stale = new Set(await claimStaleMonths(ids, month, finalAfter))
    if (stale.size > 0) {
      try {
        const calendars = await fetchCalendars(
          members.filter((member) => stale.has(member.githubId)).map((member) => member.login),
          new Date(`${month}T00:00:00Z`),
          new Date(end.getTime() - 1000)
        )
        // Keyed by GitHub id, so a login that changed hands never scores for someone else.
        await saveMonthPoints(
          month,
          new Map(
            [...calendars].flatMap(([id, days]) =>
              stale.has(id) ? [[id, monthPoints(days, month)] as const] : []
            )
          )
        )
      } catch (error) {
        console.error("[league] could not refresh points", error)
      }
    }
    return getMonthPoints(ids, month)
  }
)

/** Points change at most hourly per member, so a server asks about a league's month this often at most. */
const POINTS_CACHE_MS = 60_000
const POINTS_MAX = 200
const pointsCache = createKeyedCache<Map<number, number>>({
  max: POINTS_MAX,
  ttlMs: POINTS_CACHE_MS
})

/** Keyed by who is in the league: a join or leave is a new key, so membership is never served stale. */
const cachedPoints = (code: string, members: Member[], month: string, now: Date) =>
  pointsCache.get(`${code}:${month}`, members.map((member) => member.githubId).join(","), () =>
    loadPoints(members, month, now)
  )

/** Who takes over if the founder leaves: the oldest other member, as `removeLeagueMember` picks. */
const successorOf = (row: LeagueRow, nameOf: (login: string) => string) => {
  const next = row.members.find((member) => member.login !== row.ownerLogin)
  return next ? { login: next.login, name: nameOf(next.login) } : null
}

/**
 * A league for anyone with its link, or null when the code is malformed or unknown. The result never
 * depends on who is looking; the page and its preview image both read it.
 */
export const findLeague = createServerOnlyFn(async (input: string): Promise<League | null> => {
  const code = leagueCodeSchema.safeParse(input)
  const row = code.success ? await getLeagueRow(code.data) : null
  if (!code.success || !row) return null
  const now = new Date()
  const month = monthStart(now)
  const lastMonth = monthStart(now, -1)
  // Only people who were already members last month compete for its title.
  const veterans = row.members.filter((member) => member.joinedAt < monthEnd(lastMonth))
  // One after the other: the pooler connection can't take overlapping queries.
  const points = await cachedPoints(code.data, row.members, month, now)
  const lastPoints = await cachedPoints(code.data, veterans, lastMonth, now)
  const players = await findListPlayers(row.members.map((member) => member.login))
  const nameOf = (login: string) => players.get(login)?.name ?? login
  return {
    code: code.data,
    name: row.name,
    ownerLogin: row.ownerLogin ?? "",
    successor: successorOf(row, nameOf),
    month,
    daysLeft: daysLeft(month, now),
    full: row.members.length >= LEAGUE_LIMITS.members,
    members: rankMembers(
      row.members.flatMap(({ githubId, login }) => {
        const player = players.get(login)
        return player ? [{ login, player, points: points.get(githubId) ?? null }] : []
      })
    ),
    champions: champions(
      veterans.map(({ githubId, login }) => ({ login, points: lastPoints.get(githubId) ?? null }))
    ).map(({ login }) => nameOf(login))
  }
})

/** A league for anyone with its link. The result never depends on who is looking. */
export const getLeague = createServerFn({ method: "GET" })
  .validator(codeInput)
  .handler(async ({ data }): Promise<League> => {
    const league = await findLeague(data.code)
    if (!league) throw notFound()
    return league
  })

/** The signed-in person's own leagues; never cached between people. */
export const getMyLeagues = createServerFn({ method: "GET" }).handler(
  async (): Promise<MyLeague[]> => {
    setResponseHeader("Cache-Control", "private, no-store")
    const viewer = await getCurrentViewer()
    return viewer ? getLeaguesOf(viewer.githubId) : []
  }
)

export const createLeague = createServerFn({ method: "POST" })
  .validator(createLeagueSchema)
  .handler(async ({ data }): Promise<{ code: string }> => {
    const viewer = await requireViewer()
    const code = await insertLeague(viewer.githubId, data.name)
    if (!code) throw new Error("league:too-many")
    return { code }
  })

export const joinLeague = createServerFn({ method: "POST" })
  .validator(z.object({ code: leagueCodeSchema }))
  .handler(async ({ data }): Promise<void> => {
    const viewer = await requireViewer()
    const result = await insertLeagueMember(viewer.githubId, data.code)
    if (result !== "ok") throw new Error(`league:${result}`)
  })

export const leaveLeague = createServerFn({ method: "POST" })
  .validator(z.object({ code: leagueCodeSchema }))
  .handler(async ({ data }): Promise<void> => {
    const viewer = await requireViewer()
    if (!(await removeLeagueMember(viewer.githubId, data.code))) throw new Error("league:not-found")
  })

export const deleteLeague = createServerFn({ method: "POST" })
  .validator(z.object({ code: leagueCodeSchema }))
  .handler(async ({ data }): Promise<void> => {
    const viewer = await requireViewer()
    const result = await removeLeague(viewer.githubId, data.code)
    if (result !== "ok") throw new Error(`league:${result}`)
  })
