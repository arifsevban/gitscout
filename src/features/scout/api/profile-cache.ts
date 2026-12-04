import { z } from "zod"

import { readShared, writeShared } from "@/lib/shared-cache"

import { getCacheableProfiles, getProfile } from "@/features/scout/api/player-store"
import type { Profile } from "@/features/scout/api/player-store"
import { SCORE_VERSION } from "@/features/scout/constants/scoring.constants"
import { specialDayFlags } from "@/features/scout/helpers/special-days"
import { scoredPlayerSchema } from "@/features/scout/schemas/player.schema"
import type { ListPlayer } from "@/features/scout/types/player.types"
import { usesSampleData } from "@/env.server"

/**
 * Profiles are kept in groups rather than one by one: the shared cache is metered per read, and a crawler
 * walking every profile would otherwise cost a read each.
 */
const GROUPS = 8
const DAY_MS = 24 * 60 * 60_000
const HOUR_MS = 60 * 60_000
/** Keeps the longest life under `CHANGED_HOURS`, so no change is forgotten while a group still lives. */
const SPREAD_MS = 4 * HOUR_MS
/** The list's clock is the database's, a group's is the server's; changes this close to a read count as missed. */
const CLOCK_MARGIN_MS = 2 * 60_000

/** Raise when the stored shape of a profile changes without `SCORE_VERSION`; the cache outlives deployments. */
const FORMAT = 2

const groupSchema = z.object({
  at: z.number(),
  expires: z.number(),
  profiles: z.record(
    z.string(),
    z.object({
      player: scoredPlayerSchema,
      dreamTeam: z.array(z.string()),
      seasons: z.array(z.number()),
      day: z
        .object({
          birthMonthDay: z.string().nullable(),
          utcOffsetMinutes: z.number().nullable(),
          female: z.boolean()
        })
        .optional()
    })
  )
})

type Group = z.infer<typeof groupSchema>

type ListState = { fullAt: number; players: ListPlayer[]; changedAt: Record<string, number> }

const groups = new Map<number, Group>()
const loading = new Map<number, Promise<Group>>()

function groupOf(login: string): number {
  let hash = 0
  for (const char of login) hash = (hash * 31 + (char.codePointAt(0) ?? 0)) % 1_000_003
  return hash % GROUPS
}

async function loadGroup(index: number, players: ListPlayer[]): Promise<Group> {
  const key = `profiles:${SCORE_VERSION}.${FORMAT}:${index}`
  const shared = await readShared(key, groupSchema)
  if (shared && shared.expires > Date.now()) return shared

  // Taken before the query: what changes while it runs is treated as newer than the group.
  const at = Date.now()
  const logins = players
    .map((player) => player.login.toLowerCase())
    .filter((login) => groupOf(login) === index)
  const { profiles, complete } =
    logins.length > 0 ? await getCacheableProfiles(logins) : { profiles: {}, complete: false }
  // Cards waiting to be rescored are missing from the group, so it is read again soon. The spread keeps the
  // groups from all being read at once.
  const life = complete ? DAY_MS + Math.random() * SPREAD_MS : HOUR_MS
  const group = { at, expires: at + life, profiles }
  await writeShared(key, group, Math.ceil(life / 1000))
  return group
}

async function cachedGroup(index: number, players: ListPlayer[]): Promise<Group> {
  const known = groups.get(index)
  if (known && known.expires > Date.now()) return known
  let pending = loading.get(index)
  if (!pending) {
    pending = loadGroup(index, players).finally(() => loading.delete(index))
    loading.set(index, pending)
  }
  const group = await pending
  groups.set(index, group)
  return group
}

/**
 * A profile for any visitor: up to a day old, but read again once the list says the player changed. Country and
 * verification follow the list when it is newer, as they can be edited in the database. Special-day flags are
 * worked out at each read, since a group outlives the day it was built on.
 */
export async function cachedProfile(login: string, list: ListState): Promise<Profile | null> {
  const key = login.toLowerCase()
  const entry = list.players.find((player) => player.login.toLowerCase() === key)
  // The shared cache outlives deployments, so samples never go into it.
  if (!entry || usesSampleData) return getProfile(key)
  const group = await cachedGroup(groupOf(key), list.players)
  const stored = group.profiles[key]
  const changedAt = list.changedAt[key] ?? 0
  if (!stored || changedAt > group.at - CLOCK_MARGIN_MS) return getProfile(key)
  // `day` stays on the server, and the group entry is never changed: every read builds its own player.
  const { day, ...profile } = stored
  const { country, claimedCountry, verified } = entry
  const player =
    list.fullAt <= group.at
      ? { ...profile.player }
      : { ...profile.player, country, claimedCountry, verified }
  // Day inputs exist only for verified accounts, so a list that has since dropped verification drops the flags.
  const flags = day && player.verified ? specialDayFlags(day, new Date()) : {}
  return { ...profile, player: { ...player, ...flags } }
}
