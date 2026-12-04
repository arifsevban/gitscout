import { z } from "zod"

/** A change to the owner's email choices; only the given ones are saved. */
export const emailPrefsInputSchema = z
  .object({ weekly: z.boolean().optional(), news: z.boolean().optional() })
  .refine((prefs) => prefs.weekly !== undefined || prefs.news !== undefined)

export type EmailPrefsInput = z.infer<typeof emailPrefsInputSchema>
