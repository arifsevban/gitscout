import { COUNTRIES, UNKNOWN_COUNTRY } from "@/features/scout/constants/player-country.constants"
import type {
  CountryCode,
  CountryFilter
} from "@/features/scout/constants/player-country.constants"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"
import type { Locale } from "@/paraglide/runtime.js"

type CountryHolder = { login: string; country?: string | null; claimedCountry?: string | null }

/**
 * The player's country: first the `players.country` column (set by hand or by the card owner), then the
 * country derived from the GitHub location. `undefined` when neither is known.
 */
export function playerCountry(player: CountryHolder): CountryCode | undefined {
  const claimed = COUNTRIES.find((country) => country === player.claimedCountry)
  if (claimed) return claimed
  // Veritabanındaki özet doğrulanmadan okunur; tanınmayan değer bayrak yerine "belirsiz" olur.
  return COUNTRIES.find((country) => country === player.country)
}

/** Ülke filtresindeki karşılığı: ülkesi bilinmeyenler "belirsiz" sayılır. */
export function playerCountryFilter(player: CountryHolder): CountryFilter {
  return playerCountry(player) ?? UNKNOWN_COUNTRY
}

/**
 * Names written here instead of read from `Intl`. The US has a long name that overflows the menu ("ABD" instead of
 * "Amerika Birleşik Devletleri"); Node, Chrome and Safari name the others differently, which broke hydration.
 */
const FIXED_NAMES: Partial<Record<CountryCode, typeof m.country_us>> = {
  US: m.country_us,
  CN: m.country_cn,
  HK: m.country_hk,
  PS: m.country_ps
}

/**
 * Ülke adı verilen dilde (varsayılan: geçerli dil), tarayıcının ve Node'un kendi ülke adları listesinden
 * ("Almanya" / "Germany").
 */
export function countryName(country: CountryCode, locale: Locale = getLocale()): string {
  const fixed = FIXED_NAMES[country]
  if (fixed) return fixed({}, { locale })
  return new Intl.DisplayNames([locale], { type: "region" }).of(country) ?? country
}

type CountryCount = { country: CountryCode; count: number }

/**
 * Tabloda bulunan ülkeler, en kalabalıktan aza; eşitlikte geçerli dile göre alfabe sırası.
 * Belirsizler ayrı sayılır, menüde en sonda durur.
 */
export function countPlayerCountries(players: readonly CountryHolder[]): {
  countries: CountryCount[]
  unknown: number
} {
  const counts = new Map<CountryCode, number>()
  let unknown = 0
  for (const player of players) {
    const country = playerCountry(player)
    if (country) counts.set(country, (counts.get(country) ?? 0) + 1)
    else unknown++
  }
  const countries = sortCountryCounts([...counts].map(([country, count]) => ({ country, count })))
  return { countries, unknown }
}

/**
 * Most players first, then by country name in the page language. Counts from the server are re-sorted in the
 * browser because the server doesn't know the reader's language.
 */
export function sortCountryCounts(countries: readonly CountryCount[]): CountryCount[] {
  const collator = new Intl.Collator(getLocale())
  return [...countries].sort(
    (a, b) => b.count - a.count || collator.compare(countryName(a.country), countryName(b.country))
  )
}
