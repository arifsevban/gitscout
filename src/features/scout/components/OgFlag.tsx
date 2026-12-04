import * as FLAG_SVGS from "country-flag-icons/string/3x2"

import type { CountryCode } from "@/features/scout/constants/player-country.constants"

/** The country flag from the same flag set the site uses, as an embedded SVG; 3:2, sized by its height. */
export function OgFlag({ country, height = 36 }: { country: CountryCode; height?: number }) {
  const svg = (FLAG_SVGS as Record<string, string>)[country]
  if (!svg) return null
  const src = `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`
  return <img src={src} width={height * 1.5} height={height} style={{ borderRadius: height / 6 }} />
}
