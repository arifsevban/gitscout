import type { Locale } from "@/paraglide/runtime.js"

/**
 * A snapshot date such as "Monday, December 14". UTC, like the snapshot schedule, so the server and the
 * browser write the same text.
 */
export function snapshotDate(iso: string, locale: Locale, weekday = false): string {
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "long",
    ...(weekday ? { weekday: "long" as const } : {}),
    timeZone: "UTC"
  }).format(new Date(iso))
}
