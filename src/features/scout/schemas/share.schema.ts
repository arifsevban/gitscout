import { z } from "zod"

import { locales } from "@/paraglide/runtime.js"

/** Where the ready-made share text will go. */
const sharePlatformSchema = z.enum(["linkedin", "x"])

export type SharePlatform = z.infer<typeof sharePlatformSchema>

/** Language of the share text; chosen independently of the page language. */
const shareLocaleSchema = z.enum(locales)

export type ShareLocale = z.infer<typeof shareLocaleSchema>
