import { z } from "zod"

import { readShared, writeShared } from "@/lib/shared-cache"

import {
  countRecentPlayers,
  getLatestAdditions,
  getLatestRises,
  getRankBaseline,
  getRecentLogins,
  getRecentProfileViews,
  getWeeklyTrends
} from "@/features/scout/api/player-activity-store"
import { getListPlayers, mergeListPlayers } from "@/features/scout/api/player-store"
import { createSharedSnapshot } from "@/features/scout/api/shared-snapshot"
import type { Snapshot } from "@/features/scout/api/shared-snapshot"
import { SCORE_VERSION } from "@/features/scout/constants/scoring.constants"
import { listPlayerSchema } from "@/features/scout/schemas/player.schema"
import type { ListPlayer } from "@/features/scout/types/player.types"
import { usesSampleData } from "@/env.server"

/** Şeridin 8 kartı, listede karşılığı bulunmayan (silinmiş, henüz listeye girmemiş) kayıtlar düşse de dolsun diye fazladan çekilir. */
const LATEST_LIMIT = 12

/** A new card reaches every server within this time; the server that added it shows it at once. */
const LIST_CACHE_MS = 5 * 60_000

/**
 * The whole list is ~1.2 MB, so it is read once an hour for all servers together; in between only the changed
 * players are. Rank-only columns such as views, and edits made directly in the database, wait for the full read.
 */
const FULL_LIST_MS = 60 * 60_000
/** Longer than the oldest full copy any server accepts. */
const SHARED_TTL_SECONDS = 3 * 60 * 60

/** Only the most viewed people weigh the ready-made duels. */
const DUEL_VIEWS_LIMIT = 300
/** Days the leaderboard's views column covers. */
const VIEWS_COLUMN_DAYS = 30

/** Weeks the trend column draws: about six months. */
const TREND_WEEKS = 26

const listDataSchema = z.object({
  players: z.array(listPlayerSchema),
  /** When recently changed players last changed, by lowercase login. */
  changedAt: z.record(z.string(), z.number()),
  recentLogins: z.array(z.string()),
  latest: z.array(z.object({ login: z.string(), addedAt: z.string() })),
  lastDayCount: z.number(),
  profileViews: z.record(z.string(), z.number()),
  /** Everyone's views for the leaderboard column. */
  columnViews: z.record(z.string(), z.number())
})

type ListData = z.infer<typeof listDataSchema>

const trendsSchema = z.record(z.string(), z.array(z.number()))

const rankBaselineSchema = z.record(z.string(), z.number())

const risesSchema = z.object({
  rises: z.array(z.object({ login: z.string(), before: z.number(), after: z.number() })),
  takenAt: z.string().nullable(),
  previousAt: z.string().nullable()
})

type Rises = z.infer<typeof risesSchema>

const loadRises = async (): Promise<Rises> => {
  const { rises, takenAt, previousAt } = await getLatestRises()
  return {
    rises,
    takenAt: takenAt?.toISOString() ?? null,
    previousAt: previousAt?.toISOString() ?? null
  }
}

/**
 * Shared copies outlive deployments, so a new deployment starts from the previous one's list instead of reading
 * it all again. Raise when what is stored changes without `SCORE_VERSION`: a field's shape, the list query's
 * projection, or a constant that decides the content (`TREND_WEEKS`, the views limits, `LANGUAGE_MIN_SHARE`,
 * the Gitscout badges). Older deployments still running write the same key, so they must agree on it.
 */
const FORMAT = 1
const sharedKey = (name: string) => `${name}:${SCORE_VERSION}.${FORMAT}`

/**
 * Without a database the list is made-up players, and the shared copy outlives deployments under the same key a
 * real one uses, so samples stay in this server's memory only.
 */
function sharedStore<T>(name: string, data: z.ZodType<T>) {
  const schema = z.object({ at: z.number(), fullAt: z.number(), data })
  return {
    read: () => (usesSampleData ? Promise.resolve(null) : readShared(sharedKey(name), schema)),
    write: (snapshot: Snapshot<T>) =>
      usesSampleData
        ? Promise.resolve()
        : writeShared(sharedKey(name), snapshot, SHARED_TTL_SECONDS)
  }
}

/** Queries run one after the other: overlapping ones on a transaction pooler connection used to hang. */
const list = createSharedSnapshot<ListData>({
  freshMs: LIST_CACHE_MS,
  fullMs: FULL_LIST_MS,
  ...sharedStore("list", listDataSchema),
  loadFull: async (previous) => {
    // Son eklenenler listeden önce okunur: arada eklenen kişi şeritte olup listede eksik kalmasın.
    const latest = await getLatestAdditions(LATEST_LIMIT)
    const { players, changedAt } = await getListPlayers()
    const recentLogins = await getRecentLogins()
    const lastDayCount = await countRecentPlayers(24)
    const profileViews = await getRecentProfileViews(7, DUEL_VIEWS_LIMIT)
    const readViews = await getRecentProfileViews(VIEWS_COLUMN_DAYS, null)
    // A failed read comes back empty; the last known counts are better than a column of zeros.
    const columnViews =
      Object.keys(readViews).length > 0 ? readViews : (previous?.columnViews ?? readViews)
    return { players, changedAt, recentLogins, latest, lastDayCount, profileViews, columnViews }
  },
  update: async (data, since) => {
    const latest = await getLatestAdditions(LATEST_LIMIT)
    const changed = await getListPlayers(since)
    return {
      ...data,
      players: mergeListPlayers(data.players, changed.players),
      changedAt: { ...data.changedAt, ...changed.changedAt },
      latest,
      recentLogins: await getRecentLogins(),
      lastDayCount: await countRecentPlayers(24)
    }
  }
})

/**
 * Kept apart from the list, which every page loads: only the leaderboard and the home page draw the trend. The
 * lines hold full weeks, so they are only ever read whole.
 */
const trends = createSharedSnapshot<Record<string, number[]>>({
  freshMs: FULL_LIST_MS,
  fullMs: FULL_LIST_MS,
  ...sharedStore("trends", trendsSchema),
  loadFull: async () => Object.fromEntries(await getWeeklyTrends(TREND_WEEKS)),
  update: async () => Object.fromEntries(await getWeeklyTrends(TREND_WEEKS))
})

/** Like the trends: read whole, and only when someone turns the rank change column on. */
const rankBaseline = createSharedSnapshot<Record<string, number>>({
  freshMs: FULL_LIST_MS,
  fullMs: FULL_LIST_MS,
  ...sharedStore("rank-baseline", rankBaselineSchema),
  loadFull: () => getRankBaseline(),
  update: () => getRankBaseline()
})

/** The weekly risers change once a week; an hourly read picks up a new snapshot soon enough. */
const rises = createSharedSnapshot<Rises>({
  freshMs: FULL_LIST_MS,
  fullMs: FULL_LIST_MS,
  ...sharedStore("rises", risesSchema),
  loadFull: loadRises,
  update: loadRises
})

export async function cachedList(): Promise<ListData & { at: number; fullAt: number }> {
  const { at, fullAt, data } = await list.get()
  return { ...data, at, fullAt }
}

/** Every player, ranked. */
export async function cachedPlayers(): Promise<ListPlayer[]> {
  return (await list.get()).data.players
}

/** Call after writing something the list shows. */
export const markListStale = () => list.markStale()

/** Weekly lines by lowercase login; a failed read shows none instead of failing the table. */
export async function cachedTrends(): Promise<Record<string, number[]>> {
  try {
    return (await trends.get()).data
  } catch (error) {
    console.error("Could not read weekly trends", error)
    return {}
  }
}

/** Last week's ranks by lowercase login; a failed read shows no change instead of failing the table. */
export async function cachedRankBaseline(): Promise<Record<string, number>> {
  try {
    return (await rankBaseline.get()).data
  } catch (error) {
    console.error("Could not read the rank baseline", error)
    return {}
  }
}

/** The last week's score rises; a failed read shows none instead of failing the page. */
export async function cachedRises(): Promise<Rises> {
  try {
    return (await rises.get()).data
  } catch (error) {
    console.error("Could not read the weekly risers", error)
    return { rises: [], takenAt: null, previousAt: null }
  }
}
