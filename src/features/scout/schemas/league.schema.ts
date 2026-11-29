import { z } from "zod"

import { LEAGUE_CODE_PATTERN } from "@/constants/league.constants"

export const leagueCodeSchema = z.string().regex(LEAGUE_CODE_PATTERN)

/** Spaces are tidied first; the database checks the same limits. Text-direction overrides could garble the page. */
export const leagueNameSchema = z
  .string()
  .transform((value) => value.trim().replace(/\s+/g, " "))
  .pipe(
    z
      .string()
      .min(2)
      .max(30)
      .regex(/^[^\p{Cc}\u202A-\u202E\u2066-\u2069]+$/u)
  )

export const createLeagueSchema = z.object({ name: leagueNameSchema })

export type CreateLeagueInput = z.input<typeof createLeagueSchema>
