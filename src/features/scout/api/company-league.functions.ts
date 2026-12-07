import { notFound } from "@tanstack/react-router"
import { createServerFn, createServerOnlyFn } from "@tanstack/react-start"
import { setResponseHeader } from "@tanstack/react-start/server"
import { z } from "zod"

import {
  COMPANY_LEAGUE_MIN,
  FRIEND_LEAGUE_PUBLIC_MIN,
  LEAGUE_ACTIVE_MIN,
  LEAGUE_SCORE_TOP
} from "@/constants/league.constants"

import { getCurrentViewer } from "@/lib/auth.functions"
import type { Viewer } from "@/lib/session"
import { readShared, writeShared } from "@/lib/shared-cache"

import {
  getCompanyExceptions,
  getCompanyPlayerRows,
  getFriendLeagueRows,
  getOwnCompany,
  setCompanyStatus
} from "@/features/scout/api/company-store"
import type { CompanyException } from "@/features/scout/api/company-store"
import { cachedPlayers } from "@/features/scout/api/list-cache"
import { requireEligibleViewer, requireViewer } from "@/features/scout/api/viewer-guard"
import {
  companyLogo,
  companyName,
  companyNames,
  pickCompanyLabel,
  pickCompanyOrg
} from "@/features/scout/helpers/company-name"
import { daysLeft, monthStart, rankMembers } from "@/features/scout/helpers/league-month"
import { companySlugSchema } from "@/features/scout/schemas/league.schema"
import type {
  CompanyLeague,
  CompanyLeagueMember,
  CompanyMembership,
  LeagueBoard,
  LeagueBoardEntry,
  LeagueFace,
  PlayerCompanies,
  PlayerCompanyLeague,
  ProfileCompany
} from "@/features/scout/types/league.types"
import type { ListPlayer } from "@/features/scout/types/player.types"
import { usesSampleData } from "@/env.server"

/**
 * Company points come from calendars that refresh daily at best, so the companies and friend leagues are read together
 * twice an hour, for every server through the shared cache. Joins, leaves and requests are read on every request.
 */
const DATA_MS = 30 * 60_000
const SHARED_KEY = "company-leagues:v6"

const playerSchema = z.object({
  githubId: z.number().nullable(),
  login: z.string(),
  points: z.number()
})

const dataSchema = z.object({
  at: z.number(),
  month: z.string(),
  companies: z.array(
    z.object({
      slug: z.string(),
      name: z.string(),
      org: z.string().nullable(),
      players: z.array(playerSchema)
    })
  ),
  /** Every player's raw company field by lowercased login, for the companies on their profile. */
  people: z.record(z.string(), z.string()),
  friends: z.array(
    z.object({
      key: z.string(),
      name: z.string(),
      members: z.array(playerSchema.extend({ githubId: z.number() }))
    })
  )
})

type CompanyData = z.infer<typeof dataSchema>
type DataPlayer = z.infer<typeof playerSchema>

const nextMonth = (month: string) => monthStart(new Date(`${month}T00:00:00Z`), 1)

/** Groups players by the company their GitHub field names. Small companies are kept: a guarantor can grow them. */
async function loadData(month: string): Promise<CompanyData> {
  const next = nextMonth(month)
  // One after the other: the pooler connection can't take overlapping queries.
  const players = await getCompanyPlayerRows(month, next)
  const friends = await getFriendLeagueRows(month, next, FRIEND_LEAGUE_PUBLIC_MIN)
  const groups = new Map<
    string,
    { labels: string[]; orgs: (string | null)[]; players: DataPlayer[] }
  >()
  const people: Record<string, string> = {}
  for (const player of players) {
    people[player.login.toLowerCase()] = player.company
    const company = companyName(player.company)
    if (!company) continue
    const group = groups.get(company.slug) ?? { labels: [], orgs: [], players: [] }
    group.labels.push(company.label)
    group.orgs.push(company.org)
    group.players.push({ githubId: player.githubId, login: player.login, points: player.points })
    groups.set(company.slug, group)
  }
  return {
    at: Date.now(),
    month,
    // Only companies whose people link to one GitHub account: a name alone can be a guess ("Red Hat") or a
    // firm no one would recognise, and the account gives the league a logo and a page to check it against.
    companies: [...groups].flatMap(([slug, group]) => {
      const org = pickCompanyOrg(group.orgs)
      return org
        ? [{ slug, name: pickCompanyLabel(group.labels), org, players: group.players }]
        : []
    }),
    people,
    friends
  }
}

let local: CompanyData | null = null
let loading: Promise<CompanyData> | null = null

const isUsable = (data: CompanyData | null, month: string): data is CompanyData =>
  data !== null && data.month === month && Date.now() - data.at < DATA_MS

/** This server's copy, then the shared one, then the database; a new month always reads again. */
const cachedData = createServerOnlyFn(async (): Promise<CompanyData> => {
  const month = monthStart(new Date())
  if (isUsable(local, month)) return local
  loading ??= (async () => {
    const shared = usesSampleData ? null : await readShared(SHARED_KEY, dataSchema)
    if (isUsable(shared, month)) return shared
    const fresh = await loadData(month)
    if (!usesSampleData) await writeShared(SHARED_KEY, fresh, DATA_MS / 1000)
    return fresh
  })().finally(() => {
    loading = null
  })
  local = await loading
  return local
})

type ResolvedMember = { githubId: number | null; login: string; points: number; viaGithub: boolean }

/** Who is in a company: what GitHub says, minus those who left, plus those a member let in. */
function resolveMembers(
  players: readonly DataPlayer[],
  exceptions: readonly CompanyException[]
): ResolvedMember[] {
  const left = new Set(exceptions.filter((row) => row.status === "left").map((row) => row.githubId))
  const fromGithub = players
    .filter((player) => player.githubId === null || !left.has(player.githubId))
    .map((player) => ({ ...player, viaGithub: true }))
  const known = new Set(fromGithub.map((player) => player.login.toLowerCase()))
  const letIn = exceptions
    .filter((row) => row.status === "member" && !known.has(row.login.toLowerCase()))
    .map((row) => ({
      githubId: row.githubId,
      login: row.login,
      points: row.points,
      viaGithub: false
    }))
  return [...fromGithub, ...letIn]
}

const byLogin = (players: readonly ListPlayer[]) =>
  new Map(players.map((player) => [player.login.toLowerCase(), player]))

/** The best members' average: a league of 25 doesn't win on headcount alone. */
const leagueScore = (points: readonly number[]) => {
  const top = [...points].sort((a, b) => b - a).slice(0, LEAGUE_SCORE_TOP)
  return top.length === 0 ? 0 : Math.round(top.reduce((sum, value) => sum + value, 0) / top.length)
}

const faceOf = (player: ListPlayer): LeagueFace => ({
  login: player.login,
  avatarUrl: player.avatarUrl
})

const initialOf = (player: ListPlayer) =>
  Array.from((player.name || player.login).trim())[0]?.toLocaleUpperCase("tr") ?? "?"

function boardEntry(
  kind: LeagueBoardEntry["kind"],
  id: string,
  name: string,
  members: readonly { login: string; points: number }[],
  players: Map<string, ListPlayer>
): Omit<LeagueBoardEntry, "rank" | "logo"> {
  const listed = members.flatMap((member) => {
    const player = players.get(member.login.toLowerCase())
    return player ? [{ player, points: member.points }] : []
  })
  return {
    kind,
    id,
    name,
    members: listed.length,
    verified: listed.filter(({ player }) => player.verified).length,
    score: leagueScore(listed.map(({ points }) => points)),
    // A friend league's members are for people with its link; the ranking shows only their initials.
    initials:
      kind === "friend"
        ? [...listed]
            .sort((a, b) => b.points - a.points)
            .slice(0, 3)
            .map(({ player }) => initialOf(player))
        : [],
    faces:
      kind === "friend"
        ? []
        : [...listed]
            .sort((a, b) => b.points - a.points)
            .slice(0, 3)
            .map(({ player }) => faceOf(player))
  }
}

/**
 * Every company league and every friend league with a few members, ranked by their best members' average.
 * Active leagues (verified members) come with their count; the rest are what GitHub profiles say.
 */
export const getLeagueBoard = createServerFn({ method: "GET" }).handler(
  async (): Promise<LeagueBoard> => {
    const data = await cachedData()
    const next = nextMonth(data.month)
    // One after the other: the pooler connection can't take overlapping queries.
    const exceptions = await getCompanyExceptions(data.month, next)
    const players = byLogin(await cachedPlayers())
    const companies = data.companies.flatMap((company) => {
      const members = resolveMembers(
        company.players,
        exceptions.filter((row) => row.slug === company.slug)
      )
      return members.length >= COMPANY_LEAGUE_MIN
        ? [
            {
              ...boardEntry("company", company.slug, company.name, members, players),
              logo: companyLogo(company.org)
            }
          ]
        : []
    })
    const friends = data.friends.map((league) => ({
      ...boardEntry("friend", league.key, league.name, league.members, players),
      logo: null
    }))
    const entries = [...companies, ...friends]
      .filter((entry) => entry.members >= Math.min(COMPANY_LEAGUE_MIN, FRIEND_LEAGUE_PUBLIC_MIN))
      .sort(
        (a, b) =>
          b.score - a.score ||
          Number(b.verified >= LEAGUE_ACTIVE_MIN) - Number(a.verified >= LEAGUE_ACTIVE_MIN) ||
          a.name.localeCompare(b.name)
      )
      .map((entry, index) => ({ ...entry, rank: index + 1 }))
    return { month: data.month, daysLeft: daysLeft(data.month, new Date()), entries }
  }
)

/** One company's members and their standing; throws `notFound` for a company without a league. */
const findCompanyLeague = createServerOnlyFn(async (slug: string) => {
  const data = await cachedData()
  const company = data.companies.find((row) => row.slug === slug)
  const exceptions = await getCompanyExceptions(data.month, nextMonth(data.month), slug)
  const members = resolveMembers(company?.players ?? [], exceptions)
  if (!company || members.length < COMPANY_LEAGUE_MIN) return null
  return { data, company, exceptions, members }
})

const slugInput = z.object({ slug: companySlugSchema })

/** A company's league for anyone; nothing in it depends on who is looking. */
export const getCompanyLeague = createServerFn({ method: "GET" })
  .validator(slugInput)
  .handler(async ({ data: input }): Promise<CompanyLeague> => {
    const found = await findCompanyLeague(input.slug)
    if (!found) throw notFound()
    const players = byLogin(await cachedPlayers())
    const members = rankMembers(
      found.members.flatMap((member): Omit<CompanyLeagueMember, "rank">[] => {
        const player = players.get(member.login.toLowerCase())
        return player
          ? [{ login: player.login, player, points: member.points, viaGithub: member.viaGithub }]
          : []
      })
    )
    return {
      slug: input.slug,
      name: found.company.name,
      logo: companyLogo(found.company.org),
      org: found.company.org,
      month: found.data.month,
      daysLeft: daysLeft(found.data.month, new Date()),
      verified: members.filter((member) => member.player.verified).length,
      members
    }
  })

/** Whether the person's own GitHub profile names this company. */
const namesCompany = createServerOnlyFn(
  async (viewer: Viewer, slug: string) =>
    companyName(await getOwnCompany(viewer.githubId))?.slug === slug
)

function standing(
  viewer: Viewer,
  exceptions: readonly CompanyException[],
  fromGithub: boolean
): CompanyMembership["state"] {
  const own = exceptions.find((row) => row.githubId === viewer.githubId)
  if (fromGithub) return own?.status === "left" ? "left" : "github"
  if (own?.status === "member" || own?.status === "pending") return own.status
  return "none"
}

/** Where the signed-in person stands in a company's league, with the requests they can answer. */
export const getCompanyMembership = createServerFn({ method: "GET" })
  .validator(slugInput)
  .handler(async ({ data: input }): Promise<CompanyMembership> => {
    setResponseHeader("Cache-Control", "private, no-store")
    const viewer = await getCurrentViewer()
    if (!viewer) return { state: "none", canApprove: false, requests: [] }
    const found = await findCompanyLeague(input.slug)
    if (!found) throw notFound()
    const state = standing(viewer, found.exceptions, await namesCompany(viewer, input.slug))
    const canApprove = viewer.eligible && (state === "github" || state === "member")
    const players = byLogin(await cachedPlayers())
    const requests = canApprove
      ? found.exceptions
          .filter((row) => row.status === "pending")
          .map((row) => {
            const player = players.get(row.login.toLowerCase())
            return { login: row.login, avatarUrl: player?.avatarUrl ?? "" }
          })
      : []
    return { state, canApprove, requests }
  })

/**
 * Asks to be let in, or comes back after leaving. Someone whose GitHub profile names the company is simply in
 * again; anyone else waits for a verified member, so a request needs one to exist.
 */
export const requestCompanyLeague = createServerFn({ method: "POST" })
  .validator(slugInput)
  .handler(async ({ data: input }): Promise<void> => {
    const viewer = await requireEligibleViewer()
    const found = await findCompanyLeague(input.slug)
    if (!found) throw new Error("company:not-found")
    if (await namesCompany(viewer, input.slug)) {
      await setCompanyStatus(input.slug, viewer.githubId, null)
      return
    }
    const players = byLogin(await cachedPlayers())
    const hasApprover = found.members.some(
      (member) => players.get(member.login.toLowerCase())?.verified
    )
    if (!hasApprover) throw new Error("company:no-approver")
    const own = found.exceptions.find((row) => row.githubId === viewer.githubId)
    if (own?.status === "member") return
    await setCompanyStatus(input.slug, viewer.githubId, "pending")
  })

/** Leaves a company's league, or takes back a request; leaving never needs a verified account. */
export const leaveCompanyLeague = createServerFn({ method: "POST" })
  .validator(slugInput)
  .handler(async ({ data: input }): Promise<void> => {
    const viewer = await requireViewer()
    await setCompanyStatus(
      input.slug,
      viewer.githubId,
      (await namesCompany(viewer, input.slug)) ? "left" : null
    )
  })

/** A member lets someone in, or turns the request down; any verified member can, there are no ranks. */
export const answerCompanyRequest = createServerFn({ method: "POST" })
  .validator(slugInput.extend({ login: z.string().min(1).max(39), accept: z.boolean() }))
  .handler(async ({ data: input }): Promise<void> => {
    const viewer = await requireEligibleViewer()
    const found = await findCompanyLeague(input.slug)
    if (!found) throw new Error("company:not-found")
    const state = standing(viewer, found.exceptions, await namesCompany(viewer, input.slug))
    if (state !== "github" && state !== "member") throw new Error("company:not-member")
    const request = found.exceptions.find(
      (row) => row.status === "pending" && row.login.toLowerCase() === input.login.toLowerCase()
    )
    if (!request) throw new Error("company:not-found")
    await setCompanyStatus(
      input.slug,
      request.githubId,
      input.accept ? "member" : null,
      input.accept ? viewer.githubId : null
    )
  })

/** The company league a player's GitHub profile puts them in, with their place in it; null without one. */
const findPlayerLeague = createServerOnlyFn(
  async (data: CompanyData, login: string): Promise<PlayerCompanyLeague | null> => {
    const company = data.companies.find((row) =>
      row.players.some((player) => player.login.toLowerCase() === login)
    )
    if (!company) return null
    const found = await findCompanyLeague(company.slug)
    if (!found) return null
    const ranked = [...found.members].sort((a, b) => b.points - a.points)
    const index = ranked.findIndex((member) => member.login.toLowerCase() === login)
    if (index === -1) return null
    return {
      slug: company.slug,
      name: company.name,
      logo: companyLogo(company.org),
      rank: index + 1,
      members: ranked.length
    }
  }
)

/**
 * The companies a player's GitHub profile names, each linked to its league when it has one, and their place in
 * the league their first company puts them in. Companies without a league still show, linked to GitHub.
 */
export const getPlayerCompanyLeague = createServerFn({ method: "GET" })
  .validator(z.object({ login: z.string().min(1).max(39) }))
  .handler(async ({ data: input }): Promise<PlayerCompanies> => {
    const data = await cachedData()
    const login = input.login.toLowerCase()
    const league = await findPlayerLeague(data, login)
    const companies = companyNames(data.people[login]).map((company): ProfileCompany => {
      const row = data.companies.find((entry) => entry.slug === company.slug)
      const hasLeague =
        row !== undefined && (row.slug === league?.slug || row.players.length >= COMPANY_LEAGUE_MIN)
      return {
        name: row?.name ?? pickCompanyLabel([company.label]),
        org: company.org,
        logo: companyLogo(row?.org ?? company.org),
        slug: hasLeague ? row.slug : null
      }
    })
    return { league, companies }
  })
