import { createServerFn } from "@tanstack/react-start"
import { z } from "zod"

import { readShared, writeShared } from "@/lib/shared-cache"

import { cachedPlayers } from "@/features/scout/api/list-cache"
import { loadSeasonReport } from "@/features/scout/api/players.functions"
import type { CountryCode } from "@/features/scout/constants/player-country.constants"
import { SPECIAL_CARDS_SAMPLE_LOGIN } from "@/features/scout/constants/profile.constants"
import { countPlayerCountries } from "@/features/scout/helpers/player-country"
import { SEASON_YEAR } from "@/features/scout/helpers/season"
import type { SeasonReport } from "@/features/scout/types/season.types"

/**
 * Whose recaps the landing page shows: the site owner's in front, then two well-known developers the home
 * page already shows as examples. A login without a season this year is skipped.
 */
const SHOWCASE_LOGINS = [SPECIAL_CARDS_SAMPLE_LOGIN, "shadcn", "gaearon"] as const

/** Flags in the proof line, as on the home page. */
const PROOF_FLAGS = 5

/** The seasons and counts move a little each day; a few hours old is fine for a landing page. */
const LANDING_TTL_SECONDS = 6 * 60 * 60

/** An incomplete showcase (a failed read) is tried again sooner, but never on every view. */
const RETRY_TTL_SECONDS = 10 * 60

/** Bump when the payload's shape changes: the shared cache outlives deployments. */
const LANDING_FORMAT = 2

export type RecapLandingData = {
  /** Real recaps shown as examples, the first one in front. */
  showcase: SeasonReport[]
  /** Everyone with a card; each of them has a recap. */
  total: number
  countries: { top: CountryCode[]; total: number }
}

// Our own server's output read back from our own cache; checking every field buys nothing.
const landingSchema = z.custom<RecapLandingData>(
  (value) => typeof value === "object" && value !== null && "showcase" in value && "total" in value
)

/**
 * What the recap link's landing page shows. Kept in the shared cache, so a page view costs one cache read;
 * only when the copy has expired are the showcase seasons read again (profile and calendar per player, never
 * GitHub). The counts come from the cached player list.
 */
export const getRecapLanding = createServerFn({ method: "GET" }).handler(
  async (): Promise<RecapLandingData> => {
    const key = `recap-landing:${LANDING_FORMAT}:${SEASON_YEAR}`
    const cached = await readShared(key, landingSchema)
    if (cached) return cached

    const reports = await Promise.all(
      SHOWCASE_LOGINS.map((login) =>
        loadSeasonReport({ username: login, locale: "en" }).catch((error: unknown) => {
          // A missing example leaves the fan one short; the page works without it.
          console.error("[recap] showcase unavailable", login, error)
          return null
        })
      )
    )
    const players = await cachedPlayers()
    const { countries } = countPlayerCountries(players)
    const data: RecapLandingData = {
      showcase: reports.filter((report) => report !== null),
      total: players.length,
      countries: {
        top: countries.slice(0, PROOF_FLAGS).map((entry) => entry.country),
        total: countries.length
      }
    }
    const complete = data.showcase.length === SHOWCASE_LOGINS.length
    await writeShared(key, data, complete ? LANDING_TTL_SECONDS : RETRY_TTL_SECONDS)
    return data
  }
)
