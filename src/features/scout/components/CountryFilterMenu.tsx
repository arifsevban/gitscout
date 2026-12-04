import { Globe } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu"
import { FlagImage } from "@/features/scout/components/FlagImage"
import { COUNTRY_FLAG_URLS, FLAG_CLASS } from "@/features/scout/constants/country-flag.constants"
import { UNKNOWN_COUNTRY } from "@/features/scout/constants/player-country.constants"
import { parseCountry } from "@/features/scout/helpers/filter-params"
import { countryName, sortCountryCounts } from "@/features/scout/helpers/player-country"
import { number } from "@/features/scout/helpers/player-text"
import { useLeaderboardSearch } from "@/features/scout/hooks/use-leaderboard-search"
import type { LeaderboardFacets } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"

/** Radyo grubunda "hepsi" seçeneğinin değeri; filtreyi kaldırır. */
const ALL = "all"

type CountryFilterMenuProps = {
  facets: Pick<LeaderboardFacets, "countries" | "unknownCountry" | "countryTotal">
}

/**
 * Ülke listesi uzayabileceği için mevki ve kart filtresinden ayrı bir menü.
 * Ülkeler kalabalıktan aza sıralanır, ülkesi bilinmeyenler en altta "Belirsiz" olarak durur.
 */
export function CountryFilterMenu({ facets }: CountryFilterMenuProps) {
  const { filters, setFilters } = useLeaderboardSearch()
  const countries = sortCountryCounts(facets.countries)
  const unknown = facets.unknownCountry
  const selected = filters.country

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={m.filter_country()}
        // The button's icon padding keys on a direct svg; the flag is an img, so it gets the same padding.
        className={buttonVariants({
          variant: "outline",
          size: "sm",
          className: "has-[>img]:px-2.5"
        })}
      >
        {selected && selected !== UNKNOWN_COUNTRY ? (
          <>
            <FlagImage src={COUNTRY_FLAG_URLS[selected]} className={FLAG_CLASS} />
            {countryName(selected)}
          </>
        ) : (
          <>
            <Globe aria-hidden />
            {selected === UNKNOWN_COUNTRY ? m.country_unknown() : m.filter_country()}
          </>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="max-h-80 w-auto min-w-56 overscroll-contain">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{m.filter_country()}</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={selected ?? ALL}
            onValueChange={(value) => setFilters({ country: parseCountry(String(value)) })}
          >
            <DropdownMenuRadioItem value={ALL}>
              {m.filter_all_countries()}
              <Count value={facets.countryTotal} />
            </DropdownMenuRadioItem>
            {countries.map(({ country, count }) => {
              return (
                <DropdownMenuRadioItem key={country} value={country}>
                  <FlagImage src={COUNTRY_FLAG_URLS[country]} className={FLAG_CLASS} />
                  <span className="whitespace-nowrap">{countryName(country)}</span>
                  <Count value={count} />
                </DropdownMenuRadioItem>
              )
            })}
            {unknown > 0 || selected === UNKNOWN_COUNTRY ? (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuRadioItem value={UNKNOWN_COUNTRY}>
                  {m.country_unknown()}
                  <Count value={unknown} />
                </DropdownMenuRadioItem>
              </>
            ) : null}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function Count({ value }: { value: number }) {
  return (
    <span className="ms-auto ps-3 font-mono text-xs text-muted-foreground tabular-nums">
      {number(value)}
    </span>
  )
}
