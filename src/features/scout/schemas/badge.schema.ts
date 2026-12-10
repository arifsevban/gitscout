import { z } from "zod"

import { locales } from "@/paraglide/runtime.js"

/** README badge size: mini SVG strip, medium and full-size PNG card. */
export const badgeSizeSchema = z.enum(["mini", "medium", "full"])

export type BadgeSize = z.infer<typeof badgeSizeSchema>

/** Card badge size; the mini badge is served from a separate URL as SVG. */
export const badgeCardSizeSchema = badgeSizeSchema.exclude(["mini"])

export type BadgeCardSize = z.infer<typeof badgeCardSizeSchema>

/** Badge image language; chosen in the URL with `?lang=`, English if not given. */
export const badgeLocaleSchema = z.enum(locales)

export type BadgeLocale = z.infer<typeof badgeLocaleSchema>
