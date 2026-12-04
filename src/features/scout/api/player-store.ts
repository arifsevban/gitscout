import type { Sql } from "postgres"
import { z } from "zod"

import { CARD_FACES } from "@/constants/account.constants"
import type { CardFace, Gender } from "@/constants/account.constants"
import { TEAMS } from "@/constants/team.constants"
import type { Team } from "@/constants/team.constants"

import { getDb, getRefreshDb } from "@/lib/db"

import {
  sampleAdditions,
  sampleListPlayers,
  sampleProfile,
  sampleRankBaseline,
  sampleRisers,
  sampleSeasonFacts,
  sampleTrends
} from "@/features/scout/api/sample-store"
import { LANGUAGE_MIN_SHARE } from "@/features/scout/constants/language.constants"
import { COUNTRIES, HIDDEN_COUNTRY } from "@/features/scout/constants/player-country.constants"
import {
  RANK_CHANGE_DAYS,
  REFRESH,
  SCORE_VERSION
} from "@/features/scout/constants/scoring.constants"
import { isGithubStar } from "@/features/scout/helpers/github-star"
import { gitscoutBadges } from "@/features/scout/helpers/gitscout-badges"
import { toListPlayer } from "@/features/scout/helpers/list-player"
import { listLanguages } from "@/features/scout/helpers/player-language"
import { scorePlayer } from "@/features/scout/helpers/score-player"
import { specialDayFlags } from "@/features/scout/helpers/special-days"
import type { DayInputs } from "@/features/scout/helpers/special-days"
import {
  listPlayerSchema,
  scoredPlayerSchema,
  socialLinksSchema,
  storedPlayerSchema
} from "@/features/scout/schemas/player.schema"
import type { ListPlayer, ScoredPlayer, StoredPlayer } from "@/features/scout/types/player.types"
import type { FrozenSeason, RepoCommitCount } from "@/features/scout/types/season.types"
import type { YearCard } from "@/features/scout/types/year-card.types"
import { usesSampleData } from "@/env.server"

/**
 * Oyuncular Supabase'deki `gitscout.players` tablosunda durur. Her oyuncu GitHub'dan bir kez çekilir ve
 * bir daha değişmez; uygulama rolünün silme ya da ham veriyi güncelleme yetkisi yoktur.
 * Listeler ~3 KB'lık puan özetinden beslenir; ~70 KB'lık ham veri yalnızca puanlamada okunur.
 */

const summaryRowSchema = z.object({
  login: z.string(),
  scored: scoredPlayerSchema,
  score_version: z.number()
})

const factsRowSchema = z.object({
  login: z.string(),
  facts: z.unknown(),
  fetched_at: z.date()
})

const keyOf = (login: string) => login.toLowerCase()

/** Ham veriden puanlar; veri çekildiği andaki haliyle puanlanır, böylece sonuç zamanla kaymaz. */
function scoreStored(stored: StoredPlayer): ScoredPlayer {
  return scorePlayer(stored, new Date(stored.fetchedAt))
}

/** Local development only: outdated summaries the list rescores in memory, so a formula trial shows up there. */
const DEV_RESCORE_LIMIT = 25

/**
 * Yerel geliştirme canlı veritabanına bağlı. Yereldeki bir formül denemesi canlı puanların üstüne
 * yazmasın diye yeniden puanlama yerelde yalnızca bellekte yapılır, veritabanına yazılmaz.
 */
const PERSIST_RESCORE = !import.meta.env.DEV

/** Özet bu kodun formülünden eski mi? Daha yeni sürüm (yeni deploy) olduğu gibi kullanılır, geri puanlanmaz. */
const isOutdated = (version: number) => version < SCORE_VERSION

/** Eski formül sürümüyle yazılmış özetleri ham veriden yeniden hesaplar ve tek sorguyla günceller. */
async function rescore(logins: string[], sql: Sql = getDb()): Promise<ScoredPlayer[]> {
  if (logins.length === 0) return []
  const rows = z
    .array(factsRowSchema)
    .parse(await sql`select login, facts, fetched_at from players where login in ${sql(logins)}`)

  const scored: { login: string; player: ScoredPlayer }[] = []
  for (const row of rows) {
    const parsed = storedPlayerSchema.safeParse({
      login: row.login,
      fetchedAt: row.fetched_at.toISOString(),
      facts: row.facts
    })
    if (!parsed.success) {
      // Biçimi artık uymayan kayıt listeden çıkar; ham veri olduğu gibi saklanır.
      console.error("[db] puanlanamayan kayıt", row.login)
      continue
    }
    scored.push({ login: row.login, player: scoreStored(parsed.data) })
  }

  if (PERSIST_RESCORE && scored.length > 0) {
    const values = scored.map(({ login, player }) => [login, JSON.stringify(player), player.ovr])
    await sql`
      update players as p
      set scored = v.scored::jsonb, score_version = ${SCORE_VERSION}, ovr = v.ovr::smallint
      from (values ${sql(values)}) as v(login, scored, ovr)
      where p.login = v.login
    `
  }
  return scored.map(({ player }) => player)
}

/** Onay hesap tablosundan, ülke `players.country` sütunundan gelir. Puan özetine yazılmaz, her okumada eklenir. */
const accountColumnsSchema = z.object({
  verified: z.boolean(),
  claimed_country: z.string().nullable()
})

type AccountColumns = z.infer<typeof accountColumnsSchema>

/** Onay ve veritabanındaki ülke oyuncuya eklenir; yalnızca doluysa alan yazılır ki liste yükü büyümesin. */
function withAccount<T extends ListPlayer | ScoredPlayer>(player: T, account: AccountColumns): T {
  const claimedCountry = COUNTRIES.find((country) => country === account.claimed_country)
  const hidesLocationCountry = account.claimed_country === HIDDEN_COUNTRY
  return {
    ...player,
    ...(hidesLocationCountry ? { country: undefined } : {}),
    ...(account.verified ? { verified: true } : {}),
    // Gitscout's own badges lead so they also make the card's four badge slots.
    badges: [...gitscoutBadges(player.login), ...player.badges],
    ...(claimedCountry ? { claimedCountry } : {})
  }
}

/** How far back `changedAt` reaches; longer than a kept profile may live. */
export const CHANGED_HOURS = 30

const byRank = (a: ListPlayer, b: ListPlayer) =>
  b.ovrExact - a.ovrExact || a.login.localeCompare(b.login)

/** The list with `changed` players replaced or added, back in rank order. */
export function mergeListPlayers(players: ListPlayer[], changed: ListPlayer[]): ListPlayer[] {
  const merged = new Map(players.map((player) => [keyOf(player.login), player]))
  for (const player of changed) merged.set(keyOf(player.login), player)
  return [...merged.values()].sort(byRank)
}

/** Bütün oyuncular, genel puana göre sıralı. */
const listRowSchema = accountColumnsSchema.extend({
  login: z.string(),
  summary: listPlayerSchema,
  score_version: z.number(),
  changed_at: z.date().nullable()
})

/**
 * Bütün oyuncular, liste ekranlarının ihtiyacı kadar veriyle, genel puana göre sıralı. Hafifletme
 * SQL'de yapılır: veritabanı uzak bölgede olduğu için taşınan her bayt istek süresine yansır.
 * Rol dağılımı, repolar, arşetip ve stat parçaları atılır; statlardan yalnızca görünen puan kalır.
 * With `since`, only the players added, refreshed or whose account changed after it. `changedAt` tells, for
 * the recent ones, when that last happened: a profile kept from before it is out of date.
 */
export async function getListPlayers(
  since?: Date
): Promise<{ players: ListPlayer[]; changedAt: Record<string, number> }> {
  if (usesSampleData) return { players: sampleListPlayers(), changedAt: {} }
  const sql = getDb()
  const rows = z.array(listRowSchema).parse(
    await sql`
      select p.login, p.score_version,
        (p.scored - 'positionBreakdown' - 'topRepos' - 'archetype' - 'stats' #- '{year,weeklyTotals}')
          || jsonb_build_object('stats', (
            select jsonb_object_agg(k, jsonb_build_object('key', k, 'value', v -> 'value'))
            from jsonb_each(p.scored -> 'stats') as s(k, v)
          ), 'languages', jsonb_path_query_array(
            p.scored,
            '$.positionBreakdown.languages[*] ? (@.share >= $min).name',
            jsonb_build_object('min', ${LANGUAGE_MIN_SHARE}::numeric)
          ))
          -- Sent only for the few it is shown for: the list travels often.
          || case
            when jsonb_path_exists(
              p.scored,
              '$.positionBreakdown.languages[*] ? (@.share >= $min)',
              jsonb_build_object('min', ${LANGUAGE_MIN_SHARE}::numeric)
            ) then '{}'::jsonb
            else jsonb_strip_nulls(
              jsonb_build_object('topLanguage', p.scored #> '{positionBreakdown,languages,0,name}')
            )
          end as summary,
        coalesce(a.eligible, false) as verified,
        p.country as claimed_country,
        case when greatest(p.created_at, p.fetched_at, a.updated_at) > now() - make_interval(hours => ${CHANGED_HOURS})
          then greatest(p.created_at, p.fetched_at, a.updated_at) end as changed_at
      from players p
      -- Linked by GitHub's account id, never the login: a login can change hands.
      left join accounts a on a.github_id = p.github_id
      ${
        since
          ? sql`where p.created_at > ${since} or p.fetched_at > ${since} or a.updated_at > ${since}`
          : sql``
      }
      order by p.ovr desc, p.login
    `
  )

  // A visitor's request never rescores the list: each card's raw data is ~55 KB, and parallel servers would
  // read the same cards again. The hourly job does it; until then the older summaries show.
  const outdated = PERSIST_RESCORE
    ? []
    : rows.filter((row) => isOutdated(row.score_version)).map((row) => row.login)
  const rescored = new Map(
    (await rescore(outdated.slice(0, DEV_RESCORE_LIMIT))).map((player) => [
      keyOf(player.login),
      { ...toListPlayer(player), ...listLanguages(player) }
    ])
  )
  return {
    players: rows
      .map((row) => withAccount(rescored.get(keyOf(row.login)) ?? row.summary, row))
      .sort(byRank),
    changedAt: Object.fromEntries(
      rows.flatMap((row) => (row.changed_at ? [[row.login, row.changed_at.getTime()]] : []))
    )
  }
}

/**
 * Kayıtlı kart yüzünü profilde gösterilecek karta çevirir. Koşul artık geçerli değilse (takım kaldırıldı,
 * kişi GitHub Stars listesinden çıktı) gerçek karta düşer.
 */
function resolveCardFace(
  login: string,
  face: CardFace | null,
  team: Team | null
): Team | "github-star" | undefined {
  if (face === "team" && team) return team
  if (face === "github-star" && isGithubStar(login)) return "github-star"
  return undefined
}

const profileRowSchema = summaryRowSchema.extend(accountColumnsSchema.shape).extend({
  birth_month_day: z.string().nullable(),
  utc_offset_minutes: z.number().nullable(),
  female: z.boolean(),
  card_face: z.enum(CARD_FACES).nullable().catch(null),
  favorite_team: z.enum(TEAMS).nullable().catch(null),
  social_links: socialLinksSchema.nullable(),
  dream_team: z.array(z.string()),
  seasons: z.array(z.number())
})

type ProfileRow = z.infer<typeof profileRowSchema>

/** A profile's own data: the card, the dream team's logins in slot order and the frozen seasons, newest first. */
export type Profile = { player: ScoredPlayer; dreamTeam: string[]; seasons: number[] }

async function readProfileRows(logins: string[]): Promise<ProfileRow[]> {
  const sql = getDb()
  return z.array(profileRowSchema).parse(
    await sql`
      select p.login, p.scored, p.score_version,
        coalesce(a.eligible, false) as verified,
        p.country as claimed_country,
        case when a.eligible then to_char(a.birth_date, 'MM-DD') end as birth_month_day,
        coalesce(a.eligible and a.gender = 'female', false) as female,
        case when a.eligible then a.card_face end as card_face,
        case when a.eligible then a.favorite_team end as favorite_team,
        p.facts -> 'socialLinks' as social_links,
        -- Ham veri yalnızca doğum tarihi girilmişse ve yalnızca bu alan için okunur.
        case when a.eligible and a.birth_date is not null
          then (p.facts ->> 'utcOffsetMinutes')::int end as utc_offset_minutes,
        -- Only verified accounts have a dream team, the same rule as every other profile field.
        coalesce((
          select jsonb_agg(d.player_login order by d.slot)
          from dream_team_picks d
          where a.eligible and d.github_id = a.github_id
        ), '[]') as dream_team,
        coalesce((
          select jsonb_agg(s.year order by s.year desc)
          from seasons s
          where s.github_id = p.github_id or (p.github_id is null and s.login = p.login)
        ), '[]') as seasons
      from players p
      -- Linked by GitHub's account id, never the login: a login can change hands.
      left join accounts a on a.github_id = p.github_id
      where p.login in ${sql(logins.map(keyOf))}
    `
  )
}

function dayInputsOf(row: ProfileRow): DayInputs {
  return {
    birthMonthDay: row.birth_month_day,
    utcOffsetMinutes: row.utc_offset_minutes,
    female: row.female
  }
}

/** A profile without the flags that depend on the day, so it can be kept across days. */
function toStableProfile(row: ProfileRow, scored: ScoredPlayer): Profile {
  const cardFace = resolveCardFace(row.login, row.card_face, row.favorite_team)
  return {
    player: {
      ...withAccount(scored, row),
      ...(cardFace ? { cardFace } : {}),
      ...(row.social_links ? { socialLinks: row.social_links } : {})
    },
    dreamTeam: row.dream_team,
    seasons: row.seasons
  }
}

function toProfile(row: ProfileRow, scored: ScoredPlayer): Profile {
  const profile = toStableProfile(row, scored)
  // Only whether today is a special day reaches the browser, never the birth date or gender.
  return {
    ...profile,
    player: { ...profile.player, ...specialDayFlags(dayInputsOf(row), new Date()) }
  }
}

/** One profile as it stands now. */
export async function getProfile(login: string): Promise<Profile | null> {
  if (usesSampleData) return sampleProfile(login)
  const [row] = await readProfileRows([login])
  if (!row) return null
  const player = isOutdated(row.score_version) ? (await rescore([row.login]))[0] : row.scored
  return player ? toProfile(row, player) : null
}

/**
 * A profile as kept in the shared cache. `day` holds what the special-day flags are derived from, so they are
 * worked out when the profile is served rather than when it was stored; it must never reach the browser.
 */
export type CacheableProfile = Profile & { day?: DayInputs }

/**
 * The profiles that can be kept for a day, by lowercase login, without the day-dependent flags. Left out: cards
 * scored by an older formula; `complete` says whether any was.
 */
export async function getCacheableProfiles(
  logins: string[]
): Promise<{ profiles: Record<string, CacheableProfile>; complete: boolean }> {
  const rows = await readProfileRows(logins)
  const current = rows.filter((row) => !isOutdated(row.score_version))
  return {
    profiles: Object.fromEntries(
      current.map((row) => {
        const day = dayInputsOf(row)
        const profile: CacheableProfile = {
          ...toStableProfile(row, row.scored),
          ...(day.birthMonthDay !== null || day.female ? { day } : {})
        }
        return [row.login, profile]
      })
    ),
    complete: current.length === rows.length
  }
}

export async function getScoredPlayer(login: string): Promise<ScoredPlayer | null> {
  return (await getProfile(login))?.player ?? null
}

/**
 * Onaylı hesabın doğum tarihini yazar. İlk kayıt ve bir düzeltme: en fazla iki kez yazılabilir.
 * Aynı tarihi yeniden göndermek hak harcatmaz. Yazılamadıysa `false`.
 */
export async function updateAccountBirthDate(
  githubId: number,
  birthDate: string
): Promise<boolean> {
  const sql = getDb()
  const rows = await sql`
    update accounts
    set birth_date = ${birthDate}::date, birth_date_changes = birth_date_changes + 1, updated_at = now()
    where github_id = ${githubId}
      and eligible
      and birth_date_changes < 2
      and birth_date is distinct from ${birthDate}::date
    returning github_id
  `
  return rows.length > 0
}

/**
 * Writes the verified owner's country to `players.country`, the single source the cards read; `null` falls back to
 * the GitHub location. The rate limit lives in SQL: nothing is written until this many seconds pass since the last change.
 */
export async function updateAccountCountry(
  githubId: number,
  country: string | null,
  minIntervalSeconds: number
): Promise<boolean> {
  const sql = getDb()
  const rows = await sql`
    with account as (
      update accounts
      set country_updated_at = now(), updated_at = now()
      where github_id = ${githubId}
        and eligible
        and login is not null
        and (country_updated_at is null
          or country_updated_at < now() - make_interval(secs => ${minIntervalSeconds}))
      returning github_id
    )
    update players as p
    set country = ${country}
    from account
    where p.github_id = account.github_id
    returning p.login
  `
  return rows.length > 0
}

/** Profil bilgileri kayıtları arasında en az bu kadar saniye geçer; art arda yazmayı keser. */
const PROFILE_UPDATE_INTERVAL_SECONDS = 3

/** Remembers that the owner closed the profile setup box; the first close is kept. */
export async function dismissAccountProfileSetup(githubId: number): Promise<void> {
  const sql = getDb()
  await sql`
    update accounts set profile_setup_dismissed_at = now()
    where github_id = ${githubId} and profile_setup_dismissed_at is null
  `
}

/** Which emails the owner agreed to receive. */
export type EmailPrefs = { weekly: boolean; news: boolean }

/** The owner's email choices; both off for an unknown account. */
export async function getAccountEmailPrefs(githubId: number): Promise<EmailPrefs> {
  if (usesSampleData) return { weekly: false, news: false }
  const sql = getDb()
  const [row] = z.array(z.object({ weekly: z.boolean(), news: z.boolean() })).parse(
    await sql`
      select email_weekly_at is not null as weekly, email_news_at is not null as news
      from accounts where github_id = ${githubId}
    `
  )
  return row ?? { weekly: false, news: false }
}

/** Saves the given choices; turning one on records when, and an already given consent keeps its first date. */
export async function setAccountEmailPrefs(
  githubId: number,
  prefs: Partial<EmailPrefs>
): Promise<void> {
  const sql = getDb()
  if (prefs.weekly !== undefined) {
    await sql`
      update accounts
      set email_weekly_at = ${prefs.weekly ? sql`coalesce(email_weekly_at, now())` : null}
      where github_id = ${githubId}
    `
  }
  if (prefs.news !== undefined) {
    await sql`
      update accounts
      set email_news_at = ${prefs.news ? sql`coalesce(email_news_at, now())` : null}
      where github_id = ${githubId}
    `
  }
}

export type AccountProfileDetails = {
  city?: string | null
  gender?: Gender | null
  /** Kullanıcı adları, seçilen sırayla; boş dizi kadroyu temizler. */
  dreamTeam?: string[]
  favoriteTeam?: Team | null
  cardFace?: CardFace | null
}

/**
 * Onaylı hesabın isteğe bağlı profil bilgilerini tek işlemde yazar; yalnızca gönderilen alanlar değişir.
 * Kadro silinip yeniden yazılır. Hesap onaylı değilse ya da kadroda listede olmayan bir oyuncu varsa
 * hiçbir şey yazılmaz: denetimler yazmadan önce yapılır.
 */
export async function updateAccountProfileDetails(
  githubId: number,
  details: AccountProfileDetails
): Promise<"ok" | "not-eligible" | "unknown-player" | "rate-limit"> {
  const sql = getDb()
  return sql.begin(async (tx) => {
    // Satır kilitlenir: aynı anda gelen iki kayıt sırayla işlenir, sıklık sınırı atlanamaz.
    const [account] = z.array(z.object({ recent: z.boolean() })).parse(
      await tx`
          select coalesce(profile_updated_at > now() - make_interval(secs => ${PROFILE_UPDATE_INTERVAL_SECONDS}), false) as recent
          from accounts where github_id = ${githubId} and eligible
          for update
        `
    )
    if (!account) return "not-eligible"
    if (account.recent) return "rate-limit"

    const logins = details.dreamTeam
    if (logins && logins.length > 0) {
      const [found] = z
        .array(z.object({ count: z.coerce.number() }))
        .parse(await tx`select count(*) from players where login in ${tx(logins)}`)
      if (found?.count !== logins.length) return "unknown-player"
    }

    if (details.city !== undefined) {
      await tx`
        update accounts set city = ${details.city}, city_updated_at = now(), updated_at = now()
        where github_id = ${githubId} and city is distinct from ${details.city}
      `
    }
    if (details.gender !== undefined) {
      await tx`
        update accounts set gender = ${details.gender}, gender_updated_at = now(), updated_at = now()
        where github_id = ${githubId} and gender is distinct from ${details.gender}
      `
    }
    if (details.favoriteTeam !== undefined) {
      await tx`
        update accounts
        set favorite_team = ${details.favoriteTeam}, favorite_team_updated_at = now(), updated_at = now()
        where github_id = ${githubId} and favorite_team is distinct from ${details.favoriteTeam}
      `
    }
    if (details.cardFace !== undefined) {
      await tx`
        update accounts set card_face = ${details.cardFace}, updated_at = now()
        where github_id = ${githubId} and card_face is distinct from ${details.cardFace}
      `
    }
    if (logins !== undefined) {
      await tx`delete from dream_team_picks where github_id = ${githubId}`
      for (const [index, login] of logins.entries()) {
        await tx`
          insert into dream_team_picks (github_id, slot, player_login)
          values (${githubId}, ${index + 1}, ${login})
        `
      }
    }
    await tx`update accounts set profile_updated_at = now(), updated_at = now() where github_id = ${githubId}`
    return "ok"
  })
}

/** Son 24 saatte eklenen oyuncuların kullanıcı adları; ana sayfa vitrininde öne çıkarılırlar. */
export async function getRecentLogins(): Promise<string[]> {
  if (usesSampleData) return sampleAdditions().map((entry) => entry.login)
  const sql = getDb()
  const rows = z
    .array(z.object({ login: z.string() }))
    .parse(await sql`select login from players where created_at > now() - interval '24 hours'`)
  return rows.map((row) => row.login)
}

/** En son eklenen oyuncular, yeniden eskiye; ana sayfadaki "Son eklenenler" şeridi için. */
export async function getLatestAdditions(
  limit: number
): Promise<{ login: string; addedAt: string }[]> {
  if (usesSampleData) return sampleAdditions().slice(0, limit)
  const sql = getDb()
  const rows = z
    .array(z.object({ login: z.string(), created_at: z.date() }))
    .parse(await sql`select login, created_at from players order by created_at desc limit ${limit}`)
  return rows.map((row) => ({ login: row.login, addedAt: row.created_at.toISOString() }))
}

/**
 * IP kovası için bir yeni kart sorgusu hakkı harcar. Sınır doluysa hak harcanmaz ve `false` döner.
 * Sayım veritabanında tutulur; sunucu örnekleri arasında ortaktır ve eşzamanlı isteklerde aşılamaz.
 */
export async function takeLookup(
  bucket: string,
  limits: { hour: number; day: number }
): Promise<boolean> {
  const sql = getDb()
  const [row] = z
    .array(z.object({ ok: z.boolean() }))
    .parse(await sql`select gitscout.take_lookup(${bucket}, ${limits.hour}, ${limits.day}) as ok`)
  return row?.ok ?? false
}

/** Son `hours` saatte eklenen oyuncu sayısı. Saatlik sayım kişisel veri tutmadan toplu eklemeyi sınırlar; günlük sayım ana sayfada gösterilir. */
export async function countRecentPlayers(hours = 1): Promise<number> {
  if (usesSampleData) return sampleAdditions().length
  const sql = getDb()
  const [row] = z
    .array(z.object({ count: z.coerce.number() }))
    .parse(
      await sql`select count(*) as count from players where created_at > now() - make_interval(hours => ${hours})`
    )
  return row?.count ?? 0
}

/**
 * Profile views over the last `days` UTC days by lowercase login, for the `limit` most viewed people (null: everyone).
 * Weighs the ready-made duels and fills the leaderboard's views column. The counters are side data: when they
 * can't be read the error is reported and the result is empty, so the pages keep working without them.
 */
export async function getRecentProfileViews(
  days: number,
  limit: number | null
): Promise<Record<string, number>> {
  if (usesSampleData) return {}
  try {
    const sql = getDb()
    const rows = z.array(z.object({ login: z.string(), views: z.coerce.number() })).parse(
      await sql`
        select login, sum(views) as views
        from profile_views
        where day > (now() at time zone 'utc')::date - ${days}::int
        group by login
        order by views desc
        limit ${limit}::int
      `
    )
    return Object.fromEntries(rows.map((row) => [row.login, row.views]))
  } catch (error) {
    console.error("Could not read profile views", error)
    return {}
  }
}

/**
 * Everyone's contributions per week over the last `weeks` full weeks by lowercase login, oldest first. The
 * newest stored week is left out: it is still running, so every line would end in a fall.
 */
export async function getWeeklyTrends(weeks: number): Promise<Map<string, number[]>> {
  if (usesSampleData) return sampleTrends(weeks)
  const sql = getDb()
  const rows = z.array(z.object({ login: z.string(), weeks: z.array(z.number()) })).parse(
    await sql`
      select login, jsonb_path_query_array(
        scored -> 'year' -> 'weeklyTotals',
        '$[last - $weeks to last - 1]',
        jsonb_build_object('weeks', ${weeks}::int)
      ) as weeks
      from players
      where scored -> 'year' ? 'weeklyTotals'
    `
  )
  return new Map(rows.map((row) => [row.login, row.weeks]))
}

/**
 * The ranks the leaderboard's change column compares with, by lowercase login: the newest snapshot old enough to
 * show movement. Empty when there is none, or when it was scored by another formula.
 */
export async function getRankBaseline(): Promise<Record<string, number>> {
  if (usesSampleData) return sampleRankBaseline()
  const sql = getDb()
  const rows = z.array(z.object({ login: z.string(), rank: z.number() })).parse(
    await sql`
      select login, rank
      from player_snapshots
      where score_version = ${SCORE_VERSION}
        and taken_at = (
          select max(taken_at)
          from player_snapshots
          where taken_at between now() - make_interval(days => ${RANK_CHANGE_DAYS.max})
            and now() - make_interval(days => ${RANK_CHANGE_DAYS.min})
        )
    `
  )
  return Object.fromEntries(rows.map((row) => [keyOf(row.login), row.rank]))
}

/** A score change between the last two snapshots; ranks are left out, as the list grows between them. */
export type StoredRise = { login: string; before: number; after: number }

/**
 * Cards whose score rose between the two newest snapshots, biggest gain first, with both snapshots' times. No
 * rows when there are fewer than two, or when they were scored by different formulas: those do not compare.
 */
export async function getLatestRises(): Promise<{
  rises: StoredRise[]
  takenAt: Date | null
  previousAt: Date | null
}> {
  if (usesSampleData) return sampleRisers()
  const sql = getDb()
  const rounds = z.array(z.object({ taken_at: z.date(), score_version: z.number() })).parse(
    await sql`
        select taken_at, min(score_version) as score_version
        from player_snapshots
        group by taken_at
        order by taken_at desc
        limit 2
      `
  )
  const [latest, previous] = rounds
  if (!latest || !previous || latest.score_version !== previous.score_version) {
    return { rises: [], takenAt: latest?.taken_at ?? null, previousAt: null }
  }
  const rows = z
    .array(z.object({ login: z.string(), before: z.number(), after: z.number() }))
    .parse(
      await sql`
        select now_.login, before_.ovr as before, now_.ovr as after
        from player_snapshots now_
        join player_snapshots before_
          on before_.login = now_.login and before_.taken_at = ${previous.taken_at}
        where now_.taken_at = ${latest.taken_at} and now_.ovr > before_.ovr
        order by now_.ovr - before_.ovr desc, now_.ovr desc, now_.login
      `
    )
  return { rises: rows, takenAt: latest.taken_at, previousAt: previous.taken_at }
}

/**
 * Yeni oyuncuyu kaydeder. Kayıt zaten varsa hiçbir şey değişmez ve var olan özet döner:
 * aynı anda gelen iki istekten ilki kazanır.
 */
export async function insertPlayer(input: StoredPlayer): Promise<ScoredPlayer> {
  const stored = storedPlayerSchema.parse(input)
  const player = scoreStored(stored)
  const sql = getDb()
  await sql`
    insert into players (login, facts, scored, score_version, ovr, fetched_at)
    values (
      ${keyOf(stored.facts.login)},
      ${sql.json(stored.facts)},
      ${sql.json(player)},
      ${SCORE_VERSION},
      ${player.ovr},
      ${stored.fetchedAt}
    )
    on conflict (login) do nothing
  `
  return (await getScoredPlayer(stored.facts.login)) ?? player
}

/* ---------- Haftalık yenileme (yalnızca gitscout_refresher rolüyle) ---------- */

/** Kartlar `maxAgeDays` günü geçince sıraya girer: önce Türkiye, sonra verisi en eski olanlar. */
export async function getStaleLogins(limit: number): Promise<string[]> {
  const sql = getRefreshDb()
  const rows = z.array(z.object({ login: z.string() })).parse(
    await sql`
      select login from players
      where fetched_at < now() - make_interval(days => ${REFRESH.maxAgeDays})
      -- Türkiye first: most of the site's visitors are there, so their cards go stale the least.
      order by coalesce(country = 'TR', false) desc, fetched_at asc
      limit ${limit}
    `
  )
  return rows.map((row) => row.login)
}

/** Cards scored by an older formula, best first; `exclude` skips the ones this run already tried. */
export async function getOutdatedLogins(limit: number, exclude: string[]): Promise<string[]> {
  const sql = getRefreshDb()
  const rows = z.array(z.object({ login: z.string() })).parse(
    await sql`
      select login from players
      where score_version < ${SCORE_VERSION}
        ${exclude.length > 0 ? sql`and login not in ${sql(exclude)}` : sql``}
      order by ovr desc, login
      limit ${limit}
    `
  )
  return rows.map((row) => row.login)
}

/** Rescores the given cards from their raw data; returns how many were rescored. */
export async function rescorePlayers(logins: string[]): Promise<number> {
  return (await rescore(logins, getRefreshDb())).length
}

/** Kartın ham verisini ve puan özetini GitHub'dan yeni çekilen veriyle değiştirir. */
export async function replacePlayerFacts(login: string, input: StoredPlayer): Promise<void> {
  const stored = storedPlayerSchema.parse(input)
  const player = scoreStored(stored)
  const sql = getRefreshDb()
  await sql`
    update players
    set facts = ${sql.json(stored.facts)},
        scored = ${sql.json(player)},
        score_version = ${SCORE_VERSION},
        ovr = ${player.ovr},
        fetched_at = ${stored.fetchedAt}
    where login = ${keyOf(login)}
  `
}

/** GitHub'da artık bulunamayan hesap sıranın sonuna alınır; veri olduğu gibi kalır. */
export async function postponePlayer(login: string): Promise<void> {
  const sql = getRefreshDb()
  await sql`update players set fetched_at = now() where login = ${keyOf(login)}`
}

/* ---------- Puan ve sıra geçmişi (yalnızca gitscout_refresher rolüyle) ---------- */

/** Son turun anı ve formül sürümü; tablo boşsa `null`. */
export async function getLatestSnapshot(): Promise<{ takenAt: Date; scoreVersion: number } | null> {
  const sql = getRefreshDb()
  const [row] = z
    .array(z.object({ taken_at: z.date(), score_version: z.number() }))
    .parse(
      await sql`select taken_at, score_version from player_snapshots order by taken_at desc limit 1`
    )
  return row ? { takenAt: row.taken_at, scoreVersion: row.score_version } : null
}

/** Puanı bu kodun formül sürümünden farklı bir sürümle yazılmış oyuncu sayısı. */
export async function countUnsettledScores(): Promise<number> {
  const sql = getRefreshDb()
  const [row] = z
    .array(z.object({ count: z.coerce.number() }))
    .parse(await sql`select count(*) as count from players where score_version <> ${SCORE_VERSION}`)
  return row?.count ?? 0
}

/**
 * Bütün oyuncuların puanını ve sırasını tek turda, aynı anla yazar; yazılan satır sayısını döner.
 * Sıra liderlik tablosuyla aynı: yuvarlanmamış puana, eşitlikte kullanıcı adına göre. Sayımdan sonra
 * puanı başka bir sürümle yazılan oyuncu çıkarsa tur yazılmaz (0 döner).
 */
export async function insertSnapshot(takenAt: Date): Promise<number> {
  const sql = getRefreshDb()
  const result = await sql`
    insert into player_snapshots (login, taken_at, ovr, rank, score_version)
    select login, ${takenAt}, ovr,
      row_number() over (order by coalesce((scored ->> 'ovrExact')::float8, ovr) desc, login),
      score_version
    from players
    where not exists (select 1 from players where score_version <> ${SCORE_VERSION})
  `
  return result.count
}

const seasonFactsSchema = z.object({
  calendar: z.array(z.object({ date: z.string(), count: z.number() })),
  yearly: z.array(
    z.object({ year: z.number(), total: z.number(), reviews: z.number().optional() })
  ),
  /** Public repos with commits in the last year; missing in older records. */
  repoCommits: z.array(z.object({ repo: z.string(), commits: z.number() })).optional()
})

/**
 * The two raw fields the season page needs, read without the rest of the ~70 KB facts. Null when the
 * player isn't stored or the stored record has another shape.
 */
export async function getSeasonFacts(
  login: string
): Promise<z.infer<typeof seasonFactsSchema> | null> {
  if (usesSampleData) return sampleSeasonFacts(login)
  const sql = getDb()
  const rows = z
    .array(z.object({ calendar: z.unknown(), yearly: z.unknown(), repoCommits: z.unknown() }))
    .parse(
      await sql`
      select facts -> 'calendar' as calendar, facts -> 'yearly' as yearly,
        facts -> 'repoCommits' as "repoCommits"
      from players
      where login = ${keyOf(login)}
    `
    )
  const row = rows[0]
  if (!row) return null
  const parsed = seasonFactsSchema.safeParse({ ...row, repoCommits: row.repoCommits ?? undefined })
  return parsed.success ? parsed.data : null
}

/* ---------- Frozen seasons ---------- */

const frozenSeasonSchema = z.object({
  format: z.literal(1),
  login: z.string(),
  githubId: z.number(),
  year: z.number(),
  counts: z.array(z.number()),
  total: z.number(),
  reviews: z.number(),
  yearly: z.array(
    z.object({ year: z.number(), total: z.number(), reviews: z.number().optional() })
  ),
  repoCommits: z.array(z.object({ repo: z.string(), commits: z.number() })).optional(),
  card: listPlayerSchema
}) satisfies z.ZodType<FrozenSeason>

/**
 * The player's frozen season, matched by GitHub account id so a login that changed hands doesn't show
 * someone else's year. Cards stored before the id was kept fall back to the login.
 */
export async function getFrozenSeason(login: string, year: number): Promise<FrozenSeason | null> {
  if (usesSampleData) return null
  const sql = getDb()
  const rows = z.array(z.object({ data: z.unknown() })).parse(
    await sql`
      select s.data
      from players p
      join seasons s on s.year = ${year}
        and (s.github_id = p.github_id or (p.github_id is null and s.login = p.login))
      where p.login = ${keyOf(login)}
      order by s.frozen_at desc
      limit 1
    `
  )
  const row = rows[0]
  if (!row) return null
  const parsed = frozenSeasonSchema.safeParse(row.data)
  if (!parsed.success) {
    console.error("[db] unreadable frozen season", login, year)
    return null
  }
  return parsed.data
}

/** What freezing takes from one stored card. */
export type FreezeInputs = {
  login: string
  yearly: FrozenSeason["yearly"]
  repoCommits: RepoCommitCount[]
  scored: ScoredPlayer
}

/**
 * What freezing takes from the stored cards: the yearly totals, the repo commits and the card. The card is
 * the one kept when the year ended (`year_end_cards`, midnight in Türkiye) where there is one, so every
 * season carries the card as the year left it, however late it is frozen; the live card otherwise.
 */
export async function getFreezeInputs(
  logins: readonly string[],
  year: number,
  db: "app" | "refresh"
): Promise<FreezeInputs[]> {
  if (logins.length === 0) return []
  const sql = db === "app" ? getDb() : getRefreshDb()
  const rows = z
    .array(
      z.object({
        login: z.string(),
        yearly: z.unknown(),
        repo_commits: z.unknown(),
        scored: z.unknown(),
        claimed_country: z.string().nullable()
      })
    )
    .parse(
      await sql`
        select p.login, p.facts -> 'yearly' as yearly, p.facts -> 'repoCommits' as repo_commits,
          coalesce(y.scored, p.scored) as scored,
          case when y.scored is null then p.country else y.country end as claimed_country
        from players p
        left join lateral (
          select scored, country from year_end_cards
          where year = ${year}
            and (github_id = p.github_id or (github_id is null and login = p.login))
          limit 1
        ) y on true
        where p.login in ${sql(logins.map(keyOf))}
      `
    )
  return rows.flatMap((row) => {
    const scored = scoredPlayerSchema.safeParse(row.scored)
    if (!scored.success) {
      console.error("[db] unreadable card to freeze", row.login, year)
      return []
    }
    const yearly = frozenSeasonSchema.shape.yearly.safeParse(row.yearly)
    const repoCommits = frozenSeasonSchema.shape.repoCommits.safeParse(row.repo_commits)
    return [
      {
        login: row.login,
        yearly: yearly.success ? yearly.data : [],
        repoCommits: repoCommits.success ? (repoCommits.data ?? []) : [],
        scored: {
          ...scored.data,
          claimedCountry: COUNTRIES.find((code) => code === row.claimed_country)
        }
      }
    ]
  })
}

/** Writes a closed season once; a second write for the same account and year is ignored. */
export async function insertFrozenSeason(row: FrozenSeason, db: "app" | "refresh"): Promise<void> {
  const data = frozenSeasonSchema.parse(row)
  const sql = db === "app" ? getDb() : getRefreshDb()
  await sql`
    insert into seasons (github_id, year, login, format, data)
    values (${data.githubId}, ${data.year}, ${keyOf(data.login)}, ${data.format}, ${sql.json(data)})
    on conflict (github_id, year) do nothing
  `
}

/** Players whose season `year` isn't frozen yet: Türkiye first, each group in random order. */
export async function getUnfrozenLogins(year: number, limit: number): Promise<string[]> {
  const sql = getRefreshDb()
  const rows = z.array(z.object({ login: z.string() })).parse(
    await sql`
      select p.login from players p
      where not exists (
        select 1 from seasons s
        where s.year = ${year}
          and (s.github_id = p.github_id or (p.github_id is null and s.login = p.login))
      )
      -- Türkiye first, where most visitors are; random within each group, so an account that keeps
      -- failing can't hold the front of the queue.
      order by coalesce(p.country = 'TR', false) desc, random()
      limit ${limit}
    `
  )
  return rows.map((row) => row.login)
}

/* ---------- Year-end cards ---------- */

/** Whether `year`'s cards are already kept. */
export async function hasYearEndCards(year: number): Promise<boolean> {
  const sql = getRefreshDb()
  const [row] = z
    .array(z.object({ kept: z.boolean() }))
    .parse(await sql`select exists (select 1 from year_end_cards where year = ${year}) as kept`)
  return row?.kept ?? false
}

/**
 * Keeps every player's card for `year` in one statement, all with the same moment; returns the rows written.
 * The order is the leaderboard's. Nothing is written while some card still carries another formula, and a
 * second run for the same year writes nothing.
 */
export async function insertYearEndCards(year: number, capturedAt: Date): Promise<number> {
  const sql = getRefreshDb()
  const result = await sql`
    insert into year_end_cards (year, login, github_id, ovr, rank, score_version, scored, country, captured_at)
    select ${year}, login, github_id, ovr,
      row_number() over (order by coalesce((scored ->> 'ovrExact')::float8, ovr) desc, login),
      score_version, scored, country, ${capturedAt}
    from players
    where not exists (select 1 from players where score_version <> ${SCORE_VERSION})
    on conflict (year, login) do nothing
  `
  return result.count
}

const yearCardRowSchema = z.object({
  year: z.number(),
  rank: z.number(),
  captured_at: z.date(),
  scored: z.unknown(),
  ...accountColumnsSchema.shape
})

/**
 * The account's kept cards, newest year first, matched by GitHub account id so a login that changed hands
 * doesn't show someone else's cards. Cards kept before the id was stored fall back to the login.
 */
export async function getYearEndCards(githubId: number, login: string): Promise<YearCard[]> {
  if (usesSampleData) return []
  const sql = getDb()
  const rows = z.array(yearCardRowSchema).parse(
    await sql`
      select y.year, y.rank, y.captured_at, y.scored, y.country as claimed_country,
        coalesce(a.eligible, false) as verified
      from year_end_cards y
      left join accounts a on a.github_id = ${githubId}
      where y.github_id = ${githubId} or (y.github_id is null and y.login = ${keyOf(login)})
      order by y.year desc
    `
  )
  return rows.flatMap((row) => {
    const parsed = scoredPlayerSchema.safeParse(row.scored)
    if (!parsed.success) {
      console.error("[db] unreadable year-end card", login, row.year)
      return []
    }
    // Special-day looks belong to the day the card is viewed, not to the year it was kept.
    const {
      birthdayToday: _birthday,
      womensDayToday: _womensDay,
      cardFace: _cardFace,
      ...scored
    } = parsed.data
    const card = withAccount({ ...toListPlayer(scored), ...listLanguages(scored) }, row)
    return [{ year: row.year, rank: row.rank, capturedAt: row.captured_at.toISOString(), card }]
  })
}
