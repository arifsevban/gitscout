import { notFound } from "@tanstack/react-router"
import { createServerFn, createServerOnlyFn } from "@tanstack/react-start"
import { getRequestIP } from "@tanstack/react-start/server"
import { z } from "zod"

import { getCurrentViewer } from "@/lib/auth.functions"
import { ipBucket, UNKNOWN_IP_BUCKET } from "@/helpers/ip-bucket"

import { fetchPlayerFacts } from "@/features/scout/api/fetch-player-facts.api"
import { GithubError } from "@/features/scout/api/get-github-data.api"
import { createLookupGuard } from "@/features/scout/api/lookup-guard"
import type { LookupFailure } from "@/features/scout/api/lookup-guard"
import {
  countRecentPlayers,
  getDreamTeamLogins,
  getFrozenSeason,
  getFrozenSeasonYears,
  getLatestAdditions,
  getListPlayers,
  getRecentLogins,
  getRecentProfileViews,
  getScoredPlayer,
  getSeasonFacts,
  getWeeklyTrends,
  insertPlayer,
  takeLookup,
  updateAccountBirthDate,
  updateAccountCountry,
  updateAccountProfileDetails
} from "@/features/scout/api/player-store"
import { freezeSeason } from "@/features/scout/api/season-freeze.api"
import {
  COUNTRY_PAGE_MIN,
  TOP_PAGE_LIMIT,
  UPCOMING_LIMIT,
  UPCOMING_MIN
} from "@/features/scout/constants/country-pages.constants"
import { EXAMPLE_LOGINS } from "@/features/scout/constants/example-players.constants"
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
import { computeRanking } from "@/features/scout/helpers/score-player"
import { matchesPlayer } from "@/features/scout/helpers/search-text"
import { computeSeason, SEASON_YEAR, seasonStanding } from "@/features/scout/helpers/season"
import {
  frozenSeasonFacts,
  isFreezeWindow,
  isSeasonClosed
} from "@/features/scout/helpers/season-freeze"
import { similarPlayers } from "@/features/scout/helpers/similar-players"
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
  TopSubject
} from "@/features/scout/types/player.types"
import type { SeasonReport } from "@/features/scout/types/season.types"
import { locales } from "@/paraglide/runtime.js"

type LatestAddition = { login: string; addedAt: string }

const HOUR_MS = 60 * 60_000
/** Şeridin 8 kartı, listede karşılığı bulunmayan (silinmiş, henüz listeye girmemiş) kayıtlar düşse de dolsun diye fazladan çekilir. */
const LATEST_LIMIT = 12

/**
 * Aynı sunucu örneği bu süre içinde gelen istekleri veritabanına gitmeden karşılar. Veri haftada bir yenilenir;
 * yeni eklenen kart, ekleyen kişinin örneğinde hemen, diğer örneklerde en geç bu süre sonra listeye girer.
 */
const LIST_CACHE_MS = 5 * 60_000

/** Yeniden puanlanmayı bekleyen özet varken önbellek kısa tutulur ki her istek işi biraz daha ilerletsin. */
const PENDING_LIST_CACHE_MS = 30_000

/** Only the most viewed people weigh the ready-made duels. */
const DUEL_VIEWS_LIMIT = 300
/** Days the leaderboard's views column covers. */
const VIEWS_COLUMN_DAYS = 30

type ListSnapshot = {
  at: number
  /** Bu süre dolunca liste yeniden yüklenir. */
  ttl: number
  players: ListPlayer[]
  recentLogins: string[]
  latest: LatestAddition[]
  lastDayCount: number
  profileViews: Record<string, number>
  /** Everyone's views for the leaderboard column. */
  columnViews: Record<string, number>
}

let listCache: ListSnapshot | null = null
let listLoading: Promise<ListSnapshot> | null = null

/**
 * Liste sorgusu ~400 KB taşır ve uzak bölgedeki veritabanından birkaç saniye sürebilir. Aynı anda gelen
 * istekler (SSR, istemci, yeni sekme) aynı yüklemeyi bekler; sorgular da sırayla gider. Transaction
 * pooler'da aynı bağlantıda üst üste binen sorgular takılıp sunucuyu kilitliyordu.
 */
function loadList(): Promise<ListSnapshot> {
  listLoading ??= (async () => {
    // Son eklenenler listeden önce okunur: arada eklenen kişi şeritte olup listede eksik kalmasın.
    const latest = await getLatestAdditions(LATEST_LIMIT)
    const { players, pending } = await getListPlayers()
    const recentLogins = await getRecentLogins()
    const lastDayCount = await countRecentPlayers(24)
    const profileViews = await getRecentProfileViews(7, DUEL_VIEWS_LIMIT)
    const readViews = await getRecentProfileViews(VIEWS_COLUMN_DAYS, null)
    // A failed read comes back empty; the last known counts are better than a column of zeros.
    const columnViews =
      Object.keys(readViews).length > 0 ? readViews : (listCache?.columnViews ?? readViews)
    const ttl = pending > 0 ? PENDING_LIST_CACHE_MS : LIST_CACHE_MS
    listCache = {
      at: Date.now(),
      ttl,
      players,
      recentLogins,
      latest,
      lastDayCount,
      profileViews,
      columnViews
    }
    return listCache
  })().finally(() => {
    listLoading = null
  })
  return listLoading
}

async function cachedList(): Promise<ListSnapshot> {
  if (listCache && Date.now() - listCache.at < listCache.ttl) return listCache
  return loadList()
}

/** Weeks the trend column draws: about six months. */
const TREND_WEEKS = 26

let trendCache: { at: number; trends: Map<string, number[]> } | null = null
let trendLoading: Promise<Map<string, number[]>> | null = null

/**
 * Kept apart from the list, which every page loads: only the leaderboard draws the trend. A player added
 * since has no line until the next read. A failed read shows the last known lines, or none, instead of failing the table.
 */
async function cachedTrends(): Promise<Map<string, number[]>> {
  if (trendCache && Date.now() - trendCache.at < LIST_CACHE_MS) return trendCache.trends
  trendLoading ??= getWeeklyTrends(TREND_WEEKS)
    .then((trends) => {
      trendCache = { at: Date.now(), trends }
      return trends
    })
    .catch((error: unknown) => {
      console.error("Could not read weekly trends", error)
      return trendCache?.trends ?? new Map<string, number[]>()
    })
    .finally(() => {
      trendLoading = null
    })
  return trendLoading
}

async function cachedPlayers(): Promise<ListPlayer[]> {
  return (await cachedList()).players
}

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
    const [player, dreamTeamLogins, seasons] = await Promise.all([
      getScoredPlayer(username.data),
      getDreamTeamLogins(username.data),
      getFrozenSeasonYears(username.data)
    ])
    if (!player) throw notFound()
    const all = await cachedPlayers()
    const byLogin = new Map(all.map((entry) => [entry.login.toLowerCase(), entry]))
    return {
      ...player,
      ranking: computeRanking(player, all),
      benchmarks: computeBenchmarks(player, all),
      dreamTeam: dreamTeamLogins.flatMap((login) => byLogin.get(login.toLowerCase()) ?? []),
      similar: similarPlayers(player, all),
      seasons
    }
  })

/**
 * The season page. A closed season is read from its frozen row (frozen on first view if the hourly job
 * hasn't reached the player yet); an open one is computed from the card's rolling calendar.
 */
export const getSeason = createServerFn({ method: "GET" })
  .validator(z.object({ username: z.string(), year: z.number().int().optional() }))
  .handler(async ({ data }): Promise<SeasonReport> => {
    const username = usernameSchema.safeParse(data.username)
    if (!username.success) throw notFound()
    const year = data.year ?? SEASON_YEAR
    const now = new Date()
    const closed = isSeasonClosed(year, now)
    // A past season exists only as a frozen row; only the current season can be shown live.
    if (year !== SEASON_YEAR && !closed) throw notFound()
    const [player, facts, stored] = await Promise.all([
      getScoredPlayer(username.data),
      year === SEASON_YEAR ? getSeasonFacts(username.data) : null,
      closed ? getFrozenSeason(username.data, year) : null
    ])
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
    // Once the freezing window has passed, a season without a row stays unknown.
    const source = frozen
      ? frozenSeasonFacts(frozen)
      : isFreezeWindow(year, now) || !closed
        ? facts
        : null
    const season = source ? computeSeason(source, year) : null
    if (!source || !season) throw notFound()
    const all = await cachedPlayers()
    const self = all.find((entry) => entry.login.toLowerCase() === player.login.toLowerCase())
    return {
      player,
      card: frozen?.card ?? toListPlayer(player),
      season,
      final: frozen !== null,
      generatedAt: now.toISOString(),
      career: source.yearly.filter((entry) => entry.year <= year).sort((a, b) => a.year - b.year),
      standing: seasonStanding(self ?? player, all),
      rival: similarPlayers(player, all, 1)[0] ?? null
    }
  })

/** Rows in each home page top list. */
const HOME_TOP_LIMIT = 10
/** Cards in the "recently added" strip; the wide grid fits eight in one row. */
const HOME_RECENT_LIMIT = 8
/** Featured cards sent with the page; "Another card" cycles through them. */
const HOME_FEATURED_LIMIT = 12
/** Flags in the hero's proof line. */
const HOME_COUNTRY_FLAGS = 5

const ranked = (players: readonly ListPlayer[]) =>
  players.slice(0, HOME_TOP_LIMIT).map((player, index) => ({ ...player, rank: index + 1 }))

/** The home page's data: a few dozen players instead of the whole list. */
export const getHome = createServerFn({ method: "GET" }).handler(async (): Promise<HomeData> => {
  const { at, players, recentLogins, latest, lastDayCount } = await cachedList()
  const byLogin = new Map(players.map((player) => [player.login.toLowerCase(), player]))
  const turkish = players.filter((player) => playerCountry(player) === "TR")
  const seed = Math.floor(Date.now() / HOUR_MS)
  const recentSet = new Set(recentLogins)
  const { countries } = countPlayerCountries(players)
  return {
    top: { world: ranked(players), tr: ranked(turkish) },
    totals: { world: players.length, tr: turkish.length },
    examples: EXAMPLE_LOGINS.flatMap((login) => byLogin.get(login) ?? []),
    featured: {
      world: featuredOrder(players, recentSet, seed).slice(0, HOME_FEATURED_LIMIT),
      tr: featuredOrder(players, recentSet, seed, "TR").slice(0, HOME_FEATURED_LIMIT)
    },
    recent: latest
      .flatMap((entry) => {
        const player = byLogin.get(entry.login.toLowerCase())
        return player ? [{ player, addedAt: entry.addedAt }] : []
      })
      .slice(0, HOME_RECENT_LIMIT),
    countries: {
      top: countries.slice(0, HOME_COUNTRY_FLAGS).map((entry) => entry.country),
      total: countries.length
    },
    lastDayCount,
    generatedAt: new Date(at).toISOString()
  }
})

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

/** Countries and languages with their own page, each with those closest to one, for the "top developers" hub. */
export const getTopHub = createServerFn({ method: "GET" }).handler(async (): Promise<TopHub> => {
  const players = await cachedPlayers()
  const countries = countryGroups(players)
  const languages = languageGroups(players)
  const entries = (groups: TopGroup[]): TopEntry[] =>
    openGroups(groups).flatMap(({ players: group, min: _min, ...rest }) => {
      const [leader] = group
      return leader ? [{ ...rest, total: group.length, leader }] : []
    })
  const upcoming = (groups: TopGroup[]): TopProgress[] =>
    groups
      .filter((group) => group.players.length < group.min && group.players.length >= UPCOMING_MIN)
      .sort((a, b) => b.players.length - a.players.length)
      .slice(0, UPCOMING_LIMIT)
      .map(({ players: group, ...rest }) => ({ ...rest, total: group.length }))
  return {
    countries: entries(countries),
    languages: entries(languages),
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
  .extend({ locale: z.enum(locales), trend: z.boolean().default(false) })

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
      // Only the rows on screen carry their weeks. Read after the list: queries share one connection.
      const trends = data.trend ? await cachedTrends() : null
      return {
        slice: trends
          ? {
              ...slice,
              players: slice.players.map((player) => ({
                ...player,
                trend: trends.get(player.login.toLowerCase())
              }))
            }
          : slice,
        facets: leaderboardFacets(players),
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
    listCache = null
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
    const viewer = await getCurrentViewer()
    if (!viewer) throw new Error("account:signed-out")
    if (!viewer.eligible) throw new Error("account:not-eligible")
    const updated = await updateAccountCountry(
      viewer.githubId,
      data.country,
      COUNTRY_UPDATE_INTERVAL_SECONDS
    )
    if (!updated) throw new Error("account:rate-limit")
    listCache = null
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
    const viewer = await getCurrentViewer()
    if (!viewer) throw new Error("account:signed-out")
    if (!viewer.eligible) throw new Error("account:not-eligible")
    const updated = await updateAccountBirthDate(viewer.githubId, data.birthDate)
    if (!updated) throw new Error("account:birth-date-locked")
  })

/**
 * Giriş yapmış ve onaylı kişinin şehir, cinsiyet, rüya takımı ve favori takımını kaydeder; yalnızca gönderilen alanlar değişir.
 * Kişi oturum çerezinden okunur. Kendini kadrosuna ekleyemez; listede olmayan oyuncu seçilemez.
 */
export const updateProfileDetails = createServerFn({ method: "POST" })
  .validator(profileDetailsSchema)
  .handler(async ({ data }): Promise<void> => {
    const viewer = await getCurrentViewer()
    if (!viewer) throw new Error("account:signed-out")
    if (!viewer.eligible) throw new Error("account:not-eligible")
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
  })
