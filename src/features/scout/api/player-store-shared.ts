import type { Sql } from "postgres"
import { z } from "zod"

import { TEAMS } from "@/constants/team.constants"

import { getDb } from "@/lib/db"

import { COUNTRIES, HIDDEN_COUNTRY } from "@/features/scout/constants/player-country.constants"
import { SCORE_VERSION } from "@/features/scout/constants/scoring.constants"
import { gitscoutBadges } from "@/features/scout/helpers/gitscout-badges"
import { scorePlayer } from "@/features/scout/helpers/score-player"
import { storedPlayerSchema } from "@/features/scout/schemas/player.schema"
import type { ListPlayer, ScoredPlayer, StoredPlayer } from "@/features/scout/types/player.types"

/** Pieces every player store file shares: row keys, rescoring and the account columns added to each read. */

const factsRowSchema = z.object({
  login: z.string(),
  facts: z.unknown(),
  fetched_at: z.date()
})

export const keyOf = (login: string) => login.toLowerCase()

/** Ham veriden puanlar; veri çekildiği andaki haliyle puanlanır, böylece sonuç zamanla kaymaz. */
export function scoreStored(stored: StoredPlayer): ScoredPlayer {
  return scorePlayer(stored, new Date(stored.fetchedAt))
}

/**
 * Yerel geliştirme canlı veritabanına bağlı. Yereldeki bir formül denemesi canlı puanların üstüne
 * yazmasın diye yeniden puanlama yerelde yalnızca bellekte yapılır, veritabanına yazılmaz.
 */
export const PERSIST_RESCORE = !import.meta.env.DEV

/** Eski formül sürümüyle yazılmış özetleri ham veriden yeniden hesaplar ve tek sorguyla günceller. */
export async function rescore(logins: string[], sql: Sql = getDb()): Promise<ScoredPlayer[]> {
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
export const accountColumnsSchema = z.object({
  verified: z.boolean(),
  claimed_country: z.string().nullable(),
  // Only the list read selects it; the other reads leave it out and get null.
  card_team: z.enum(TEAMS).nullable().catch(null)
})

export type AccountColumns = z.infer<typeof accountColumnsSchema>

/** Onay ve veritabanındaki ülke oyuncuya eklenir; yalnızca doluysa alan yazılır ki liste yükü büyümesin. */
export function withAccount<T extends ListPlayer | ScoredPlayer>(
  player: T,
  account: AccountColumns
): T {
  const claimedCountry = COUNTRIES.find((country) => country === account.claimed_country)
  const hidesLocationCountry = account.claimed_country === HIDDEN_COUNTRY
  return {
    ...player,
    ...(hidesLocationCountry ? { country: undefined } : {}),
    ...(account.verified ? { verified: true } : {}),
    // Gitscout's own badges lead so they also make the card's four badge slots.
    badges: [...gitscoutBadges(player.login), ...player.badges],
    ...(claimedCountry ? { claimedCountry } : {}),
    ...(account.card_team ? { cardTeam: account.card_team } : {})
  }
}
