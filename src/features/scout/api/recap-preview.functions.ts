import { createServerFn } from "@tanstack/react-start"

import {
  sampleListPlayers,
  sampleProfile,
  sampleSeasonFacts
} from "@/features/scout/api/sample-store"
import { toListPlayer } from "@/features/scout/helpers/list-player"
import { computeSeason, SEASON_YEAR, seasonStanding } from "@/features/scout/helpers/season"
import {
  seasonFieldRank,
  seasonLanguageRank,
  seasonRival
} from "@/features/scout/helpers/season-highlight"
import type { SeasonReport } from "@/features/scout/types/season.types"

/** The made-up developer whose recap the landing page shows: an Icon card, so the glow is at its best. */
const PREVIEW_LOGIN = "sample-icon"

/**
 * A recap built from the sample developers, for the recap link's landing page. Nothing is read from the
 * database: the samples and their year are made up in code. Null only if the sample is missing.
 */
export const getRecapPreview = createServerFn({ method: "GET" }).handler(
  async (): Promise<SeasonReport | null> => {
    const profile = sampleProfile(PREVIEW_LOGIN)
    const facts = sampleSeasonFacts(PREVIEW_LOGIN)
    if (!profile || !facts) return null
    const season = computeSeason(facts, SEASON_YEAR)
    if (!season) return null
    const all = sampleListPlayers()
    const card = all.find((entry) => entry.login === PREVIEW_LOGIN) ?? toListPlayer(profile.player)
    const rival = seasonRival(card, all, "en")
    return {
      player: profile.player,
      card,
      season,
      final: false,
      generatedAt: new Date().toISOString(),
      career: facts.yearly
        .filter((entry) => entry.year <= SEASON_YEAR)
        .sort((a, b) => a.year - b.year),
      standing: seasonStanding(card, all),
      fieldRank: seasonFieldRank(card, all),
      rival: rival?.player ?? null,
      rivalLocal: rival?.local ?? false,
      languageRank: seasonLanguageRank(card, all)
    }
  }
)
