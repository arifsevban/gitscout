import { notFound } from "@tanstack/react-router"
import { createServerFn, createServerOnlyFn } from "@tanstack/react-start"
import { getRequestIP } from "@tanstack/react-start/server"
import { z } from "zod"

import { ipBucket, UNKNOWN_IP_BUCKET } from "@/helpers/ip-bucket"

import {
  dismissAccountProfileSetup,
  updateAccountBirthDate,
  updateAccountCountry,
  updateAccountProfileDetails
} from "@/features/scout/api/account-store"
import { fetchPlayerFacts } from "@/features/scout/api/fetch-player-facts.api"
import { GithubError } from "@/features/scout/api/get-github-data.api"
import {
  cachedList,
  cachedPlayers,
  cachedRankBaseline,
  cachedRises,
  cachedTrends,
  markListStale
} from "@/features/scout/api/list-cache"
import { createLookupGuard } from "@/features/scout/api/lookup-guard"
import type { LookupFailure } from "@/features/scout/api/lookup-guard"
import { countRecentPlayers } from "@/features/scout/api/player-activity-store"
import { getScoredPlayer } from "@/features/scout/api/player-store"
import { insertPlayer, takeLookup } from "@/features/scout/api/player-write-store"
import { cachedProfile } from "@/features/scout/api/profile-cache"
import { cachedFrozenSeason, cachedSeasonFacts } from "@/features/scout/api/season-cache"
import { freezeSeason } from "@/features/scout/api/season-freeze.api"
import { getSeasonFacts } from "@/features/scout/api/season-store"
import { requireEligibleViewer, requireViewer } from "@/features/scout/api/viewer-guard"
import {
  COUNTRY_PAGE_MIN,
  TOP_PAGE_LIMIT,
  UPCOMING_LIMIT,
  UPCOMING_MIN
} from "@/features/scout/constants/country-pages.constants"
import {
  EXAMPLE_LOGINS,
  TR_DUEL_SAMPLE_LOGINS
} from "@/features/scout/constants/example-players.constants"
import { LANGUAGE_PAGE_MIN, LANGUAGE_SLUGS } from "@/features/scout/constants/language.constants"
import { COUNTRIES } from "@/features/scout/constants/player-country.constants"
import { SPECIAL_CARDS_SAMPLE_LOGIN } from "@/features/scout/constants/profile.constants"
import {
  NEW_LOOKUPS_PER_IP,
  NEW_PLAYERS_PER_HOUR,
  NOT_FOUND_TTL_MS
} from "@/features/scout/constants/scoring.constants"
import { computeBenchmarks } from "@/features/scout/helpers/benchmarks"
import { ageOn } from "@/features/scout/helpers/birthday"
import {
  countryFromSlug,
  countrySlug,
  playersByCountry
} from "@/features/scout/helpers/country-pages"
import { countrySummary } from "@/features/scout/helpers/country-summary"
import { dailyBest } from "@/features/scout/helpers/daily-best"
import type { DailyBestSlot } from "@/features/scout/helpers/daily-best"
import { popularPresets } from "@/features/scout/helpers/duel-presets"
import type { DuelPreset } from "@/features/scout/helpers/duel-presets"
import { featuredOrder } from "@/features/scout/helpers/featured-players"
import { isGithubStar } from "@/features/scout/helpers/github-star"
import { leaderboardFacets, queryLeaderboard } from "@/features/scout/helpers/leaderboard-query"
import { toListPlayer } from "@/features/scout/helpers/list-player"
import { pickRandomRival } from "@/features/scout/helpers/pick-random-rival"
import { countPlayerCountries, playerCountry } from "@/features/scout/helpers/player-country"
import { languageFromSlug, playersByLanguage } from "@/features/scout/helpers/player-language"
import { rankChanges } from "@/features/scout/helpers/rank-change"
import { computeRanking } from "@/features/scout/helpers/score-player"
import { matchesPlayer } from "@/features/scout/helpers/search-text"
import { computeSeason, SEASON_YEAR, seasonStanding } from "@/features/scout/helpers/season"
import {
  frozenSeasonFacts,
  isFreezeWindow,
  isSeasonClosed
} from "@/features/scout/helpers/season-freeze"
import {
  seasonFieldRank,
  seasonLanguageRank,
  seasonRival
} from "@/features/scout/helpers/season-highlight"
import type { SeasonRival } from "@/features/scout/helpers/season-highlight"
import { seasonRepos } from "@/features/scout/helpers/season-story"
import { similarPlayers } from "@/features/scout/helpers/similar-players"
import { specialSample } from "@/features/scout/helpers/special-sample"
import { weeklyRisers } from "@/features/scout/helpers/weekly-risers"
import { leaderboardSearchSchema } from "@/features/scout/schemas/leaderboard-search.schema"
import { addPlayerSchema, usernameSchema } from "@/features/scout/schemas/player.schema"
import { profileDetailsSchema } from "@/features/scout/schemas/profile.schema"
import type { AddPlayerEvent, ScoutingStage } from "@/features/scout/types/add-player.types"
import type {
  HomeData,
  LeaderboardFacets,
  LeaderboardSlice,
  ListPlayer,
  PlayerDetail,
  ScoredPlayer,
  Top,
  TopEntry,
  TopHub,
  TopProgress,
  TopSubject,
  WeeklyRisers
} from "@/features/scout/types/player.types"
import type { SeasonReport } from "@/features/scout/types/season.types"
import { usesSampleData } from "@/env.server"
import { locales } from "@/paraglide/runtime.js"

const HOUR_MS = 60 * 60_000
/**
 * Önbellekteki listenin ilk `limit` oyuncusu ve verinin anı; herkese açık `/api/top.json` için.
 * `createServerOnlyFn` şart: düz bir fonksiyon, rota dosyası üzerinden veritabanı istemcisini tarayıcı
 * paketine taşıyor ve sayfa açılışta çöküyordu.
 */
export const getTopPlayers = createServerOnlyFn(
  async (limit: number): Promise<{ generatedAt: string; players: ListPlayer[] }> => {
    const { at, players } = await cachedList()
    return { generatedAt: new Date(at).toISOString(), players: players.slice(0, limit) }
  }
)

/**
 * README rozeti için oyuncunun genel sıradaki yeri; kayıtlı değilse `null`. Önbellekteki listeden
 * okunur, böylece GitHub'ın görsel proxy'sinden gelen istekler veritabanına yük bindirmez.
 */
export const getBadgePlayer = createServerOnlyFn(
  async (login: string): Promise<{ rank: number; player: ListPlayer } | null> => {
    const key = login.toLowerCase()
    const players = await cachedPlayers()
    const index = players.findIndex((player) => player.login.toLowerCase() === key)
    const player = players[index]
    return player ? { rank: index + 1, player } : null
  }
)

export const getPlayer = createServerFn({ method: "GET" })
  // Geçersiz kullanıcı adı doğrulama hatası (500) değil, "bulunamadı" (404) sayılır.
  .validator(z.object({ username: z.string() }))
  .handler(async ({ data }): Promise<PlayerDetail> => {
    const username = usernameSchema.safeParse(data.username)
    if (!username.success) throw notFound()
    const list = await cachedList()
    const profile = await cachedProfile(username.data, list)
    if (!profile) throw notFound()
    const { player, dreamTeam, seasons } = profile
    // Read after the list and profile: queries share one connection.
    const { rises } = await cachedRises()
    const key = player.login.toLowerCase()
    const rise = rises.find((entry) => entry.login.toLowerCase() === key)
    const all = list.players
    const byLogin = new Map(all.map((entry) => [entry.login.toLowerCase(), entry]))
    return {
      ...player,
      ranking: computeRanking(player, all),
      benchmarks: computeBenchmarks(player, all),
      dreamTeam: dreamTeam.flatMap((login) => byLogin.get(login.toLowerCase()) ?? []),
      similar: similarPlayers(player, all),
      seasons,
      weeklyRise: rise ? { before: rise.before, after: rise.after } : null
    }
  })

/**
 * The season page. A closed season is read from its frozen row (frozen on first view if the hourly job
 * hasn't reached the player yet); an open one is computed from the card's rolling calendar.
 */
const rivalOf = (rival: SeasonRival | null) => ({
  rival: rival?.player ?? null,
  rivalLocal: rival?.local ?? false
})

export const getSeason = createServerFn({ method: "GET" })
  .validator(
    z.object({
      username: z.string(),
      year: z.number().int().optional(),
      // The page's language picks the rival's pool, so each language is its own report.
      locale: z.enum(["en", "tr"]).default("en")
    })
  )
  .handler(({ data }) => loadSeasonReport(data))

/**
 * One player's season report, for the page and for its link preview. Throws `notFound` when the player or
 * the season can't be shown.
 */
export const loadSeasonReport = createServerOnlyFn(
  async (data: { username: string; year?: number; locale: "en" | "tr" }): Promise<SeasonReport> => {
    const username = usernameSchema.safeParse(data.username)
    if (!username.success) throw notFound()
    const year = data.year ?? SEASON_YEAR
    const now = new Date()
    const closed = isSeasonClosed(year, now)
    // A past season exists only as a frozen row; only the current season can be shown live.
    if (year !== SEASON_YEAR && !closed) throw notFound()
    // The list and the profile groups are shared copies: a listed player costs no card read here.
    const list = await cachedList()
    const key = username.data.toLowerCase()
    const self = list.players.find((entry) => entry.login.toLowerCase() === key)
    const [profile, stored] = await Promise.all([
      cachedProfile(username.data, list),
      closed ? cachedFrozenSeason(username.data, year) : null
    ])
    const player = profile?.player
    if (!player) throw notFound()
    let frozen = stored
    if (closed && !frozen) {
      try {
        frozen = await freezeSeason(player.login, year, { now, db: "app" })
      } catch (error) {
        // The page still opens from the rolling calendar; the hourly job freezes the season later.
        console.error("[season] freeze on view failed", player.login, error)
      }
    }
    // The rolling calendar is ~14 KB, so it is read only when no frozen row answers for the season. Once the
    // freezing window has passed, a season without a row stays unknown.
    const live = !frozen && year === SEASON_YEAR && (!closed || isFreezeWindow(year, now))
    const facts = !live
      ? null
      : self
        ? await cachedSeasonFacts(username.data, self.fetchedAt)
        : await getSeasonFacts(username.data)
    const source = frozen ? frozenSeasonFacts(frozen) : facts
    const season = source ? computeSeason(source, year) : null
    if (!source || !season) throw notFound()
    const all = list.players
    return {
      player,
      card: frozen?.card ?? toListPlayer(player),
      season,
      final: frozen !== null,
      generatedAt: now.toISOString(),
      career: source.yearly.filter((entry) => entry.year <= year).sort((a, b) => a.year - b.year),
      standing: seasonStanding(self ?? player, all),
      fieldRank: seasonFieldRank(self ?? toListPlayer(player), all),
      ...rivalOf(seasonRival(self ?? toListPlayer(player), all, data.locale)),
      // From the same cached list as the rest: no extra query.
      languageRank: seasonLanguageRank(self ?? toListPlayer(player), all),
      // A frozen season keeps the repos it was frozen with; the live window would drift into the next year.
      repos: seasonRepos((frozen ? frozen.repoCommits : facts?.repoCommits) ?? [], player.login)
    }
  }
)

/** Rows in each home page top list. */
const HOME_TOP_LIMIT = 10
/** Cards in the "recently added" strip; the wide grid fits eight in one row. */
const HOME_RECENT_LIMIT = 8
/** Risers on the home strip: one row of the wide grid. */
const HOME_RISERS_LIMIT = 8
/** Featured cards sent with the page; "Another card" cycles through them. */
const HOME_FEATURED_LIMIT = 12
/** Cards per tab in the home page's "top by country / language" section; two rows of three. */
const HOME_TOP_ENTRIES = 6
/** Flags in the hero's proof line. */
const HOME_COUNTRY_FLAGS = 5

const ranked = (players: readonly ListPlayer[], trends: Record<string, number[]>) =>
  players.slice(0, HOME_TOP_LIMIT).map((player, index) => ({
    ...player,
    rank: index + 1,
    trend: trends[player.login.toLowerCase()]
  }))

/** The home page's data: a few dozen players instead of the whole list. */
export const getHome = createServerFn({ method: "GET" }).handler(async (): Promise<HomeData> => {
  const { at, players, recentLogins, latest, lastDayCount } = await cachedList()
  // Read after the list: queries share one connection.
  const trends = await cachedTrends()
  const rises = await cachedRises()
  const byLogin = new Map(players.map((player) => [player.login.toLowerCase(), player]))
  const turkish = players.filter((player) => playerCountry(player) === "TR")
  const seed = Math.floor(Date.now() / HOUR_MS)
  const recentSet = new Set(recentLogins)
  const { countries } = countPlayerCountries(players)
  const featured = {
    world: featuredOrder(players, recentSet, seed).slice(0, HOME_FEATURED_LIMIT),
    tr: featuredOrder(players, recentSet, seed, "TR").slice(0, HOME_FEATURED_LIMIT)
  }
  return {
    top: { world: ranked(players, trends), tr: ranked(turkish, trends) },
    totals: { world: players.length, tr: turkish.length },
    examples: EXAMPLE_LOGINS.flatMap((login) => byLogin.get(login) ?? []),
    featured,
    // A different seed from the featured card, which is also left out, so the two never show the same person.
    specialSample: {
      world: specialSample(players, seed + 1, "world", featured.world[0]?.login),
      tr: specialSample(players, seed + 1, "tr", featured.tr[0]?.login)
    },
    duelSample: { tr: TR_DUEL_SAMPLE_LOGINS.flatMap((login) => byLogin.get(login) ?? []) },
    topCountries: topEntries(countryGroups(players)).slice(0, HOME_TOP_ENTRIES),
    topLanguages: topEntries(languageGroups(players)).slice(0, HOME_TOP_ENTRIES),
    recent: latest
      .flatMap((entry) => {
        const player = byLogin.get(entry.login.toLowerCase())
        return player ? [{ player, addedAt: entry.addedAt }] : []
      })
      .slice(0, HOME_RECENT_LIMIT),
    risers: weeklyRisers(rises, players, HOME_RISERS_LIMIT),
    countries: {
      top: countries.slice(0, HOME_COUNTRY_FLAGS).map((entry) => entry.country),
      total: countries.length
    },
    lastDayCount,
    generatedAt: new Date(at).toISOString()
  }
})

/** Every card whose score rose between the last two weekly snapshots, for the risers page. */
export const getRisers = createServerFn({ method: "GET" }).handler(
  async (): Promise<WeeklyRisers> => {
    const players = await cachedPlayers()
    return weeklyRisers(await cachedRises(), players)
  }
)

type TopGroup = TopSubject & { slug: string; min: number; players: ListPlayer[] }

const countryGroups = (players: ListPlayer[]): TopGroup[] =>
  [...playersByCountry(players)].map(([country, group]) => ({
    kind: "country",
    country,
    slug: countrySlug(country),
    min: COUNTRY_PAGE_MIN,
    players: group
  }))

const languageGroups = (players: ListPlayer[]): TopGroup[] =>
  [...playersByLanguage(players)].map(([language, group]) => ({
    kind: "language",
    language,
    slug: LANGUAGE_SLUGS[language],
    min: LANGUAGE_PAGE_MIN,
    players: group
  }))

/** Groups big enough for a page, biggest first. */
const openGroups = (groups: TopGroup[]): TopGroup[] =>
  groups
    .filter((group) => group.players.length >= group.min)
    .sort((a, b) => b.players.length - a.players.length)

/** Open groups as hub entries: name, size and the number one. */
const topEntries = (groups: TopGroup[]): TopEntry[] =>
  openGroups(groups).flatMap(({ players: group, min: _min, ...rest }) => {
    const [leader] = group
    return leader ? [{ ...rest, total: group.length, leader }] : []
  })

/** Countries and languages with their own page, each with those closest to one, for the "top developers" hub. */
export const getTopHub = createServerFn({ method: "GET" }).handler(async (): Promise<TopHub> => {
  const players = await cachedPlayers()
  const countries = countryGroups(players)
  const languages = languageGroups(players)
  const upcoming = (groups: TopGroup[]): TopProgress[] =>
    groups
      .filter((group) => group.players.length < group.min && group.players.length >= UPCOMING_MIN)
      .sort((a, b) => b.players.length - a.players.length)
      .slice(0, UPCOMING_LIMIT)
      .map(({ players: group, ...rest }) => ({ ...rest, total: group.length }))
  return {
    countries: topEntries(countries),
    languages: topEntries(languages),
    upcomingCountries: upcoming(countries),
    upcomingLanguages: upcoming(languages),
    countryMin: COUNTRY_PAGE_MIN,
    languageMin: LANGUAGE_PAGE_MIN
  }
})

/** The country or language behind a `/top/…` segment; their segments never overlap. */
function topGroupFromSlug(slug: string, players: ListPlayer[]): TopGroup | null {
  const country = countryFromSlug(slug)
  if (country) {
    return {
      kind: "country",
      country,
      slug: countrySlug(country),
      min: COUNTRY_PAGE_MIN,
      players: playersByCountry(players).get(country) ?? []
    }
  }
  const language = languageFromSlug(slug)
  if (!language) return null
  return {
    kind: "language",
    language,
    slug: LANGUAGE_SLUGS[language],
    min: LANGUAGE_PAGE_MIN,
    players: playersByLanguage(players).get(language) ?? []
  }
}

/**
 * One top page's data by its URL segment, or null for an unknown segment. Server-only so the page and its
 * link preview image read the same cached list.
 */
export const findTop = createServerOnlyFn(async (slug: string): Promise<Top | null> => {
  const group = topGroupFromSlug(slug, await cachedPlayers())
  if (!group) return null
  const { players, ...rest } = group
  return {
    ...rest,
    unlocked: players.length >= group.min,
    ...countrySummary(players),
    players: players
      .slice(0, TOP_PAGE_LIMIT)
      .map((player, index) => ({ ...player, rank: index + 1 }))
  }
})

/** One country's or language's page by its URL segment; an unknown segment is a 404. */
export const getTop = createServerFn({ method: "GET" })
  .validator(z.object({ slug: z.string().max(60) }))
  .handler(async ({ data }): Promise<Top> => {
    const top = await findTop(data.slug)
    if (!top) throw notFound()
    return top
  })

/** URL segments of the countries and languages that have a page, for the sitemap. */
export const getTopPageSlugs = createServerOnlyFn(async (): Promise<string[]> => {
  const players = await cachedPlayers()
  return openGroups([...countryGroups(players), ...languageGroups(players)]).map(
    (group) => group.slug
  )
})

const leaderboardSliceSchema = leaderboardSearchSchema
  .pick({
    q: true,
    pos: true,
    rarity: true,
    country: true,
    language: true,
    program: true,
    verified: true,
    sort: true,
    dir: true,
    limit: true
  })
  .extend({
    locale: z.enum(locales),
    trend: z.boolean().default(false),
    change: z.boolean().default(false)
  })

/** One page of the leaderboard plus its filter options; the table never receives the whole list. */
export const getLeaderboardSlice = createServerFn({ method: "GET" })
  .validator(leaderboardSliceSchema)
  .handler(
    async ({
      data
    }): Promise<{
      slice: LeaderboardSlice
      facets: LeaderboardFacets
      dailyBest: { world: DailyBestSlot[]; tr: DailyBestSlot[] }
    }> => {
      const { players, recentLogins, columnViews } = await cachedList()
      const viewed = players.map((player) => ({
        ...player,
        views: columnViews[player.login.toLowerCase()] ?? 0
      }))
      const slice = queryLeaderboard(viewed, data, data.locale)
      // Only the rows on screen carry these. Read after the list: queries share one connection.
      const trends = data.trend ? await cachedTrends() : null
      // Worked out over the whole list, so a filter or another sort doesn't change it.
      const changes = data.change
        ? rankChanges(
            players.map((player) => player.login),
            await cachedRankBaseline()
          )
        : null
      return {
        slice: {
          ...slice,
          players: slice.players.map((player) => {
            const login = player.login.toLowerCase()
            return {
              ...player,
              ...(trends ? { trend: trends[login] } : {}),
              ...(changes ? { change: changes.get(login) } : {})
            }
          })
        },
        facets: leaderboardFacets(players, data),
        dailyBest: {
          world: dailyBest(players, recentLogins),
          tr: dailyBest(
            players.filter((player) => playerCountry(player) === "TR"),
            recentLogins
          )
        }
      }
    }
  )

/** Rows a player search returns; the picker shows a short list and narrows as you type. */
const SEARCH_LIMIT = 20

const loginSchema = z.string().min(1).max(39)

const searchPlayersSchema = z.object({
  q: z.string().max(100),
  /** Logins to leave out, e.g. the other side of a duel or players already picked. */
  exclude: z.array(loginSchema).max(10).default([]),
  locale: z.enum(locales)
})

/** Players matching a name or login, best OVR first; an empty query returns the top players. */
export const searchPlayers = createServerFn({ method: "GET" })
  .validator(searchPlayersSchema)
  .handler(async ({ data }): Promise<ListPlayer[]> => {
    const players = await cachedPlayers()
    const excluded = new Set(data.exclude.map((login) => login.toLowerCase()))
    const results: ListPlayer[] = []
    for (const player of players) {
      if (results.length === SEARCH_LIMIT) break
      if (excluded.has(player.login.toLowerCase())) continue
      if (matchesPlayer(player, data.q, data.locale)) results.push(player)
    }
    return results
  })

/** The listed players in the given order; unknown logins are skipped. */
export const getPlayersByLogin = createServerFn({ method: "GET" })
  .validator(z.object({ logins: z.array(loginSchema).max(10) }))
  .handler(async ({ data }): Promise<ListPlayer[]> => {
    const players = await cachedPlayers()
    const byLogin = new Map(players.map((player) => [player.login.toLowerCase(), player]))
    return data.logins.flatMap((login) => byLogin.get(login.toLowerCase()) ?? [])
  })

/** Cached list data for the given logins, keyed by lower-case login; for other server code. */
export const findListPlayers = createServerOnlyFn(
  async (logins: readonly string[]): Promise<Map<string, ListPlayer>> => {
    const wanted = new Set(logins.map((login) => login.toLowerCase()))
    return new Map(
      (await cachedPlayers()).flatMap((player) =>
        wanted.has(player.login.toLowerCase())
          ? [[player.login.toLowerCase(), player] as const]
          : []
      )
    )
  }
)

/** A random player for the duel picker's dice button, never one of `exclude`; close to `ovr` when given. */
export const getRandomPlayer = createServerFn({ method: "GET" })
  .validator(
    z.object({ exclude: z.array(loginSchema).max(2).default([]), ovr: z.number().optional() })
  )
  .handler(async ({ data }): Promise<ListPlayer | null> => {
    const excluded = new Set(data.exclude.map((login) => login.toLowerCase()))
    const pool = (await cachedPlayers()).filter(
      (player) => !excluded.has(player.login.toLowerCase())
    )
    return pickRandomRival(pool, data.ovr)
  })

/** Popular duels shown under the picker. */
const POPULAR_PRESETS = 6

/**
 * Popular duel suggestions for Türkiye and the world. Without a seed the current hour is used, so the
 * server and the browser draw the same pairs; "shuffle" asks again with a random seed.
 */
export const getDuelPresets = createServerFn({ method: "GET" })
  .validator(z.object({ seed: z.number().int().nonnegative().optional() }))
  .handler(async ({ data }): Promise<{ seed: number; tr: DuelPreset[]; world: DuelPreset[] }> => {
    const { players, profileViews } = await cachedList()
    const seed = data.seed ?? Math.floor(Date.now() / HOUR_MS)
    const turkish = players.filter((player) => playerCountry(player) === "TR")
    return {
      seed,
      tr: popularPresets(turkish, seed, profileViews, POPULAR_PRESETS),
      world: popularPresets(players, seed, profileViews, POPULAR_PRESETS)
    }
  })

/**
 * The fallback card on the special cards page: the site owner's, else the top player. Nothing personal,
 * since pages may be cached; the browser swaps in the viewer's own card after sign-in is known.
 */
export const getSpecialCardsSample = createServerFn({ method: "GET" }).handler(
  async (): Promise<ListPlayer | null> => {
    const players = await cachedPlayers()
    const owner = SPECIAL_CARDS_SAMPLE_LOGIN.toLowerCase()
    return players.find((player) => player.login.toLowerCase() === owner) ?? players[0] ?? null
  }
)

/**
 * GitHub hataları istemciye sabit bir kodla gider (`github:not-found`); mesaj arayüzde dile göre yazılır.
 * Sunucu tarafındaki ayrıntı `cause` içinde ve logda kalır.
 */
async function fetchFacts(login: string, onStage?: (stage: ScoutingStage) => void) {
  try {
    return await fetchPlayerFacts(login, new Date(), onStage)
  } catch (error) {
    if (error instanceof GithubError) throw new Error(`github:${error.kind}`, { cause: error })
    throw error
  }
}

/**
 * Sınır dolduğunda ya da token yokken GitHub'a gidilmez, kota harcanmaz. Diğer hatalarda sorgu GitHub'a
 * ulaşmıştır; bulunamayan ad ayrıca hatırlanır.
 */
function classifyLookupFailure(error: unknown): LookupFailure {
  if (!(error instanceof Error)) return "costly"
  // Saatlik sınırın ve IP sınırının kendi hataları: nedeni yok, GitHub'a gidilmedi.
  if (error.message === "github:rate-limit" && error.cause === undefined) return "free"
  if (error.message === "limit:ip-lookups") return "free"
  const { cause } = error
  if (!(cause instanceof GithubError)) return "costly"
  if (cause.kind === "not-found") return "not-found"
  if (cause.kind === "rate-limit" || cause.kind === "missing-token") return "free"
  return "costly"
}

const lookups = createLookupGuard({
  windowMs: HOUR_MS,
  notFoundTtlMs: NOT_FOUND_TTL_MS,
  classify: classifyLookupFailure
})

/**
 * İsteği yapanın IP kovası. Vercel X-Forwarded-For başlığını kendisi yazar; istemcinin gönderdiği değer
 * kullanılmaz. Akışlı yanıtta istek bağlamı sonradan kaybolabileceği için işleyicinin başında okunur.
 */
function requestIpBucket(): string {
  return ipBucket(getRequestIP({ xForwardedFor: true }))
}

/**
 * Oyuncu kayıtlıysa GitHub'a gitmeden döner. Değilse bir kez çekilip kaydedilir;
 * kayıtlı veri sonradan değiştirilemez. Saatlik sınıra başarısız sorgular da sayılır: yoksa var olmayan
 * adlarla GitHub kotası sınırsızca harcanabilir ve yeni kartlar da yenileme de durur.
 */
async function createPlayer(
  username: string,
  lookupBucket: string,
  onStage?: (stage: ScoutingStage) => void
): Promise<ScoredPlayer> {
  const existing = await getScoredPlayer(username)
  if (existing) return existing
  if (usesSampleData) throw new Error("sample:read-only")

  // Aynı ad için süren sorguya katılan istek aşama bildirimi almaz; yalnızca sonucu bekler.
  return lookups.run(username.toLowerCase(), async () => {
    if ((await countRecentPlayers()) + lookups.recentFailures() >= NEW_PLAYERS_PER_HOUR) {
      throw new Error("github:rate-limit")
    }
    // Hak yalnızca GitHub'a gerçekten gidilecekken harcanır: kayıtlı kart, süren sorgu ve az önce
    // bulunamayan ad buraya hiç ulaşmaz.
    // IP okunamazsa herkes aynı kovaya düşer ve site toptan kilitlenirdi; o durumda yalnızca ortak sınır geçerli.
    if (lookupBucket === UNKNOWN_IP_BUCKET) {
      console.warn("[limit] istek IP'si okunamadı; kişi başı sınır atlandı")
    } else if (!(await takeLookup(lookupBucket, NEW_LOOKUPS_PER_IP))) {
      throw new Error("limit:ip-lookups")
    }

    const facts = await fetchFacts(username, onStage)
    const player = await insertPlayer({
      login: facts.login,
      fetchedAt: new Date().toISOString(),
      facts
    })
    markListStale()
    return player
  })
}

export const addPlayer = createServerFn({ method: "POST" })
  .validator(addPlayerSchema)
  .handler(
    async ({ data }): Promise<ScoredPlayer> => await createPlayer(data.username, requestIpBucket())
  )

/**
 * `addPlayer` ile aynı işi yapar; GitHub'dan veri toplanırken biten her aşamayı akışla bildirir.
 * Kayıtlı oyuncuda aşama gelmez, doğrudan `done` döner. Hata, akış okunurken fırlatılır.
 */
export const addPlayerStream = createServerFn({ method: "POST" })
  .validator(addPlayerSchema)
  .handler(async function* ({ data }): AsyncGenerator<AddPlayerEvent> {
    // Aşamalar geri çağrıyla gelir; kuyruk onları sırayla akışa aktarır.
    const queue: AddPlayerEvent[] = []
    // Geri çağrılar bu nesneyi değiştirir; ayrı değişkenler döngüde hep ilk değeriyle görünürdü.
    const signal: { finished: boolean; wake?: () => void } = { finished: false }
    const push = (event: AddPlayerEvent) => {
      queue.push(event)
      signal.wake?.()
    }

    const task = createPlayer(data.username, requestIpBucket(), (stage) =>
      push({ type: "stage", ...stage })
    )
      .then((player) => push({ type: "done", player }))
      .finally(() => {
        signal.finished = true
        signal.wake?.()
      })

    for (;;) {
      const next = queue.shift()
      if (next) {
        yield next
        continue
      }
      if (signal.finished) break
      await new Promise<void>((resolve) => {
        signal.wake = resolve
      })
      signal.wake = undefined
    }
    // Hata varsa burada yeniden fırlar ve istemcide akışı okuyan döngüye ulaşır.
    await task
  })

/** Aynı kişinin ülke değişiklikleri arasında en az bu kadar saniye geçer. */
const COUNTRY_UPDATE_INTERVAL_SECONDS = 10

const updateCountrySchema = z.object({ country: z.enum(COUNTRIES).nullable() })

/**
 * Giriş yapmış ve onaylı kişinin ülkesini değiştirir; `null` seçimi kaldırır. Kim olduğu yalnızca sunucudaki
 * oturum çerezinden okunur: istekte kullanıcı adı ya da kimlik alınmaz, kişi yalnızca kendi kaydını değiştirebilir.
 */
export const updateProfileCountry = createServerFn({ method: "POST" })
  .validator(updateCountrySchema)
  .handler(async ({ data }): Promise<void> => {
    const viewer = await requireEligibleViewer()
    const updated = await updateAccountCountry(
      viewer.githubId,
      data.country,
      COUNTRY_UPDATE_INTERVAL_SECONDS
    )
    if (!updated) throw new Error("account:rate-limit")
    markListStale()
  })

/** GitHub 13 yaş altına hesap açtırmaz; üst sınır yazım hatalarını yakalar. */
const BIRTH_AGE_RANGE = { min: 13, max: 100 } as const

const updateBirthDateSchema = z.object({
  birthDate: z.iso.date().refine((value) => {
    const age = ageOn(value, new Date())
    return age !== null && age >= BIRTH_AGE_RANGE.min && age <= BIRTH_AGE_RANGE.max
  })
})

/**
 * Giriş yapmış ve onaylı kişinin doğum tarihini kaydeder. İlk kayıt ve bir düzeltme hakkı vardır;
 * sınır SQL'de uygulanır. Kişi yalnızca oturum çerezinden okunur, kendi kaydından başkasına yazamaz.
 */
export const updateBirthDate = createServerFn({ method: "POST" })
  .validator(updateBirthDateSchema)
  .handler(async ({ data }): Promise<void> => {
    const viewer = await requireEligibleViewer()
    const updated = await updateAccountBirthDate(viewer.githubId, data.birthDate)
    if (!updated) throw new Error("account:birth-date-locked")
    markListStale()
  })

/**
 * Giriş yapmış ve onaylı kişinin şehir, cinsiyet, rüya takımı ve favori takımını kaydeder; yalnızca gönderilen alanlar değişir.
 * Kişi oturum çerezinden okunur. Kendini kadrosuna ekleyemez; listede olmayan oyuncu seçilemez.
 */
export const updateProfileDetails = createServerFn({ method: "POST" })
  .validator(profileDetailsSchema)
  .handler(async ({ data }): Promise<void> => {
    const viewer = await requireEligibleViewer()
    if (data.dreamTeam?.includes(viewer.login.toLowerCase()))
      throw new Error("account:dream-team-self")
    // Kalıcı kart yüzü: GitHub Star kartı yalnızca programdakilere, takım kartı favori takım seçiliyken.
    if (data.cardFace === "github-star" && !isGithubStar(viewer.login))
      throw new Error("account:card-face-not-allowed")
    const team = data.favoriteTeam !== undefined ? data.favoriteTeam : viewer.favoriteTeam
    if (data.cardFace === "team" && !team) throw new Error("account:card-face-not-allowed")
    const result = await updateAccountProfileDetails(viewer.githubId, data)
    if (result === "not-eligible") throw new Error("account:not-eligible")
    if (result === "unknown-player") throw new Error("account:dream-team-unknown-player")
    if (result === "rate-limit") throw new Error("account:rate-limit")
    markListStale()
  })

/** Closes the profile setup box for the signed-in owner on every device. */
export const dismissProfileSetup = createServerFn({ method: "POST" }).handler(
  async (): Promise<void> => {
    const viewer = await requireViewer()
    await dismissAccountProfileSetup(viewer.githubId)
  }
)

/** Social proof on the login page: how many accounts signed in, and a few of their avatars. */
export type VerifiedProof = { count: number; avatars: { login: string; avatarUrl: string }[] }

/** Read from the cached list, so it costs no extra database traffic. */
export const getVerifiedProof = createServerFn({ method: "GET" }).handler(
  async (): Promise<VerifiedProof> => {
    const verified = (await cachedPlayers()).filter((player) => player.verified)
    return {
      count: verified.length,
      avatars: verified.slice(0, 5).map(({ login, avatarUrl }) => ({ login, avatarUrl }))
    }
  }
)
