import { notFound } from "@tanstack/react-router"
import { createServerFn, createServerOnlyFn } from "@tanstack/react-start"
import { setResponseHeader } from "@tanstack/react-start/server"
import { z } from "zod"

import {
  FRIEND_LEAGUE_PUBLIC_MIN,
  LEAGUE_ACTIVE_MIN,
  LEAGUE_SCORE_TOP
} from "@/constants/league.constants"

import { getCurrentViewer } from "@/lib/auth.functions"
import { readShared, writeShared } from "@/lib/shared-cache"

import { getCompanyPlayerRows, getFriendLeagueRows } from "@/features/scout/api/company-store"
import { cachedPlayers } from "@/features/scout/api/list-cache"
import { isListedCompany } from "@/features/scout/helpers/company-listing"
import {
  companyLogo,
  companyName,
  companyNames,
  handleRoot,
  pickCompanyLabel,
  pickCompanyOrg
} from "@/features/scout/helpers/company-name"
import { canSeeCompanyRace } from "@/features/scout/helpers/company-race"
import { daysLeft, monthStart, rankMembers } from "@/features/scout/helpers/league-month"
import { companySlugSchema } from "@/features/scout/schemas/league.schema"
import type {
  CompanyLeague,
  CompanyMember,
  CompanyRace,
  LeagueBoard,
  LeagueBoardEntry,
  LeagueFace,
  LeagueMember,
  PlayerCompanies,
  PlayerCompanyLeague,
  ProfileCompany
} from "@/features/scout/types/league.types"
import type { ListPlayer } from "@/features/scout/types/player.types"
import { usesSampleData } from "@/env.server"

/**
 * Company points come from calendars that refresh daily at best, so the companies and friend leagues are read together
 * twice an hour, for every server through the shared cache.
 */
const DATA_MS = 30 * 60_000
const SHARED_KEY = "company-leagues:v7"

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
      /** Slugs of plain names that joined this league because the account name holds them. */
      aliases: z.array(z.string()),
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

/** Groups players by the company their GitHub field names; small companies are kept for their profiles. */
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
  // Only companies whose people link to one GitHub account: a name alone can be a guess ("Red Hat") or a
  // firm no one would recognise, and the account gives the league a logo and a page to check it against.
  const linked = [...groups].flatMap(([slug, group]) => {
    const org = pickCompanyOrg(group.orgs)
    const aliases: string[] = []
    return org ? [{ slug, org, group, aliases }] : []
  })
  const byRoot = new Map(
    linked.flatMap((company) => {
      const root = handleRoot(company.slug)
      return root ? [[root, company] as const] : []
    })
  )
  // People who forgot the @ (`Acme` beside `@acmecom`) join that league, unless their name has an account of its own.
  for (const [slug, group] of groups) {
    const company = byRoot.get(slug.replace(/-/g, ""))
    if (!company || company.slug === slug || group.orgs.some((org) => org !== null)) continue
    company.group.labels.push(...group.labels)
    company.group.players.push(...group.players)
    company.aliases.push(slug)
  }
  return {
    at: Date.now(),
    month,
    companies: linked.map(({ slug, org, group, aliases }) => ({
      slug,
      name: pickCompanyLabel(group.labels),
      org,
      aliases,
      players: group.players
    })),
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

const byRating = (a: { player: ListPlayer }, b: { player: ListPlayer }) =>
  b.player.ovrExact - a.player.ovrExact || a.player.login.localeCompare(b.player.login)

type ListedMember = { player: ListPlayer; points: number }

/** Whether a login belongs to a verified account, from the cached player list. */
const verifiedIn = (players: Map<string, ListPlayer>) => (login: string) =>
  players.get(login.toLowerCase())?.verified === true

const listMembers = (
  members: readonly { login: string; points: number }[],
  players: Map<string, ListPlayer>
): ListedMember[] =>
  members.flatMap((member) => {
    const player = players.get(member.login.toLowerCase())
    return player ? [{ player, points: member.points }] : []
  })

/**
 * Monthly points only ever count for people who chose to take part: a friend league's members joined it, a
 * company league races its verified members once there are enough of them. Everyone else is only named there.
 */
function boardEntry(
  kind: LeagueBoardEntry["kind"],
  id: string,
  name: string,
  members: readonly { login: string; points: number }[],
  players: Map<string, ListPlayer>
): Omit<LeagueBoardEntry, "rank" | "logo"> {
  const listed = listMembers(members, players)
  const verified = listed.filter(({ player }) => player.verified)
  if (kind === "friend") {
    return {
      kind,
      id,
      name,
      members: listed.length,
      verified: verified.length,
      score: leagueScore(listed.map(({ points }) => points)),
      // A friend league's members are for people with its link; the ranking shows only their initials.
      initials: [...listed]
        .sort((a, b) => b.points - a.points)
        .slice(0, 3)
        .map(({ player }) => initialOf(player)),
      faces: []
    }
  }
  return {
    kind,
    id,
    name,
    members: listed.length,
    verified: verified.length,
    score:
      verified.length >= LEAGUE_ACTIVE_MIN
        ? leagueScore(verified.map(({ points }) => points))
        : null,
    initials: [],
    // By card rating, which is public anyway: faces picked by points would give the race away.
    faces: [...listed]
      .sort(byRating)
      .slice(0, 3)
      .map(({ player }) => faceOf(player))
  }
}

/**
 * Every company league and every friend league with a few members. Leagues with a score are ranked by it; company
 * leagues without enough verified members follow alphabetically, so a company is easy to find.
 */
export const getLeagueBoard = createServerFn({ method: "GET" }).handler(
  async (): Promise<LeagueBoard> => {
    const data = await cachedData()
    const players = byLogin(await cachedPlayers())
    const companies = data.companies.flatMap((company) =>
      isListedCompany({ org: company.org, members: company.players }, verifiedIn(players))
        ? [
            {
              ...boardEntry("company", company.slug, company.name, company.players, players),
              logo: companyLogo(company.org)
            }
          ]
        : []
    )
    const friends = data.friends.map((league) => ({
      ...boardEntry("friend", league.key, league.name, league.members, players),
      logo: null
    }))
    const entries = [
      ...companies,
      ...friends.filter((entry) => entry.members >= FRIEND_LEAGUE_PUBLIC_MIN)
    ]
    const ranked = entries
      .flatMap((entry) => (entry.score === null ? [] : [{ ...entry, score: entry.score }]))
      .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
      .map((entry, index) => ({ ...entry, rank: index + 1 }))
    const listed = entries
      .filter((entry) => entry.score === null)
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((entry) => ({ ...entry, rank: null }))
    return {
      month: data.month,
      daysLeft: daysLeft(data.month, new Date()),
      entries: [...ranked, ...listed]
    }
  }
)

/** The slugs of every company league page, for the sitemap; read from the same cache as the pages. */
export const getCompanyLeagueSlugs = createServerOnlyFn(async (): Promise<string[]> => {
  const data = await cachedData()
  const players = byLogin(await cachedPlayers())
  return data.companies
    .filter((company) =>
      isListedCompany({ org: company.org, members: company.players }, verifiedIn(players))
    )
    .map((company) => company.slug)
})

/**
 * One company's members, however few: every company linked to a GitHub account has a page, so a profile can
 * always point to it. Only listed companies (`isListedCompany`) are on the board and in the sitemap.
 */
const findCompanyLeague = createServerOnlyFn(async (slug: string) => {
  const data = await cachedData()
  const company = data.companies.find((row) => row.slug === slug)
  if (!company) return null
  return { data, company, members: company.players }
})

const slugInput = z.object({ slug: companySlugSchema })

/**
 * A company's people for anyone, highest card first. Nothing in it depends on who is looking and it carries no
 * monthly points: being named at a company on GitHub isn't agreeing to have your month compared there.
 */
export const getCompanyLeague = createServerFn({ method: "GET" })
  .validator(slugInput)
  .handler(async ({ data: input }): Promise<CompanyLeague> => {
    const found = await findCompanyLeague(input.slug)
    if (!found) throw notFound()
    const players = byLogin(await cachedPlayers())
    const members: CompanyMember[] = listMembers(found.members, players)
      .sort(byRating)
      .map(({ player }) => ({ login: player.login, player }))
    return {
      slug: input.slug,
      name: found.company.name,
      logo: companyLogo(found.company.org),
      org: found.company.org,
      month: found.data.month,
      verified: members.filter((member) => member.player.verified).length,
      listed: isListedCompany(
        { org: found.company.org, members: found.members },
        verifiedIn(players)
      ),
      members
    }
  })

/** The company's verified members ranked by this month's points. */
const raceOf = (
  members: readonly { login: string; points: number }[],
  players: Map<string, ListPlayer>
) =>
  rankMembers(
    listMembers(members, players)
      .filter(({ player }) => player.verified)
      .map(({ player, points }): Omit<LeagueMember, "rank"> => ({
        login: player.login,
        player,
        points
      }))
  )

/**
 * The monthly race among a company's verified members, only for one of them: the viewer has to be verified and
 * named at the company on GitHub. Anyone else gets null, so the points never leave the server for them.
 */
export const getCompanyRace = createServerFn({ method: "GET" })
  .validator(slugInput)
  .handler(async ({ data: input }): Promise<CompanyRace | null> => {
    // The answer depends on who is asking: no shared cache may keep it.
    setResponseHeader("Cache-Control", "private, no-store")
    const found = await findCompanyLeague(input.slug)
    if (!found || !canSeeCompanyRace(await getCurrentViewer(), found.members)) return null
    const players = byLogin(await cachedPlayers())
    return {
      month: found.data.month,
      daysLeft: daysLeft(found.data.month, new Date()),
      members: raceOf(found.members, players)
    }
  })

/**
 * The company league a player's GitHub profile puts them in; null without one. Their place in its race is
 * worked out only for the verified person themselves.
 */
const findPlayerLeague = createServerOnlyFn(
  async (
    data: CompanyData,
    login: string,
    ownRace: boolean
  ): Promise<PlayerCompanyLeague | null> => {
    const company = data.companies.find((row) =>
      row.players.some((player) => player.login.toLowerCase() === login)
    )
    if (!company) return null
    const found = await findCompanyLeague(company.slug)
    if (!found) return null
    const race = ownRace ? raceOf(found.members, byLogin(await cachedPlayers())) : []
    return {
      slug: company.slug,
      name: company.name,
      logo: companyLogo(company.org),
      rank: race.find((member) => member.login.toLowerCase() === login)?.rank ?? null,
      members: found.members.length
    }
  }
)

/**
 * The companies a player's GitHub profile names, each with its league page when it is linked to a GitHub account,
 * and the league their first company puts them in. A plain name without an account is shown as text.
 */
export const getPlayerCompanyLeague = createServerFn({ method: "GET" })
  .validator(z.object({ login: z.string().min(1).max(39) }))
  .handler(async ({ data: input }): Promise<PlayerCompanies> => {
    // The person's own place rides along when they ask for themselves: no shared cache may keep it.
    setResponseHeader("Cache-Control", "private, no-store")
    const data = await cachedData()
    const login = input.login.toLowerCase()
    const viewer = await getCurrentViewer()
    const ownRace = viewer?.eligible === true && viewer.login.toLowerCase() === login
    const league = await findPlayerLeague(data, login, ownRace)
    const companies = companyNames(data.people[login]).map((company): ProfileCompany => {
      const row = data.companies.find(
        (entry) => entry.slug === company.slug || entry.aliases.includes(company.slug)
      )
      const org = company.org ?? row?.org ?? null
      return {
        name: row?.name ?? pickCompanyLabel([company.label]),
        org,
        logo: companyLogo(org),
        slug: row?.slug ?? null
      }
    })
    return { league, companies }
  })
