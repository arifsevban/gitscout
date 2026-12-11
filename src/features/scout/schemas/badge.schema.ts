import { z } from "zod"

import { locales } from "@/paraglide/runtime.js"

/** README badge size: mini SVG strip, medium and full-size PNG card. */
export const badgeSizeSchema = z.enum(["mini", "medium", "full"])

export type BadgeSize = z.infer<typeof badgeSizeSchema>

/** Card badge size; the mini badge is served from a separate URL as SVG. */
export const badgeCardSizeSchema = badgeSizeSchema.exclude(["mini"])

export type BadgeCardSize = z.infer<typeof badgeCardSizeSchema>

/**
 * What the badge draws, chosen with `?type=`: the card (default, so existing README addresses keep working) or the
 * player as a code snippet. Each type accepts its own sizes with `?size=`.
 */
export const badgeTypeSchema = z.enum(["card", "code"])

export type BadgeType = z.infer<typeof badgeTypeSchema>

/** Sizes of the code badge: one drawing, scaled. */
export const codeBadgeSizeSchema = badgeCardSizeSchema

export type CodeBadgeSize = z.infer<typeof codeBadgeSizeSchema>

/** The options in the README picker: the three card sizes and the code badge. */
export const badgeStyleSchema = z.enum([...badgeSizeSchema.options, "code"])

export type BadgeStyle = z.infer<typeof badgeStyleSchema>

/** Badge image language; chosen in the URL with `?lang=`, English if not given. */
export const badgeLocaleSchema = z.enum(locales)

export type BadgeLocale = z.infer<typeof badgeLocaleSchema>
