import { z } from "zod"

import { locales } from "@/paraglide/runtime.js"

/** Hazır paylaşım metninin gideceği yer. */
const sharePlatformSchema = z.enum(["linkedin", "x"])

export type SharePlatform = z.infer<typeof sharePlatformSchema>

/** Paylaşım metninin dili; sayfa dilinden bağımsız seçilir. */
export const shareLocaleSchema = z.enum(locales)

export type ShareLocale = z.infer<typeof shareLocaleSchema>
