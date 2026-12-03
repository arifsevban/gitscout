import { createServerFn } from "@tanstack/react-start"

import { cachedList } from "@/features/scout/api/list-cache"
import type { CountryCode } from "@/features/scout/constants/player-country.constants"
import { featuredOrder } from "@/features/scout/helpers/featured-players"
import { countPlayerCountries } from "@/features/scout/helpers/player-country"
import type { ListPlayer } from "@/features/scout/types/player.types"

/** Cards sent with the page; "Another card" cycles through them, as on the home page. */
const FEATURED_LIMIT = 12
/** Flags in the proof line, as on the home page. */
const PROOF_FLAGS = 5

const HOUR_MS = 60 * 60_000

export type RecapLandingData = {
  /** The home page's card of the hour first, then the rest of its featured order; per page language. */
  featured: { world: ListPlayer[]; tr: ListPlayer[] }
  /** Everyone with a card; each of them has a recap. */
  total: number
  countries: { top: CountryCode[]; total: number }
}

/**
 * What the recap link's landing page shows, all from the cached player list: the same featured cards as the
 * home page (same seed, so the same card of the hour) and the counts. No season is read here.
 */
export const getRecapLanding = createServerFn({ method: "GET" }).handler(
  async (): Promise<RecapLandingData> => {
    const { players, recentLogins } = await cachedList()
    const seed = Math.floor(Date.now() / HOUR_MS)
    const recent = new Set(recentLogins)
    const { countries } = countPlayerCountries(players)
    return {
      featured: {
        world: featuredOrder(players, recent, seed).slice(0, FEATURED_LIMIT),
        tr: featuredOrder(players, recent, seed, "TR").slice(0, FEATURED_LIMIT)
      },
      total: players.length,
      countries: {
        top: countries.slice(0, PROOF_FLAGS).map((entry) => entry.country),
        total: countries.length
      }
    }
  }
)
