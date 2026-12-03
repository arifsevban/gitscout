import { Link } from "@tanstack/react-router"
import { ArrowRight } from "lucide-react"

import { getLangParam } from "@/helpers/localized-url"

import { buttonVariants } from "@/components/ui/button"
import { TopEntryCard } from "@/features/scout/components/TopEntryCard"
import type { TopEntry } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"

/**
 * The countries with the most cards, each linking to its own top page, and a link to all countries and
 * languages. Same cards as the hub page, so the two read as one place.
 */
export function HomeTopCountries({ entries }: { entries: TopEntry[] }) {
  if (entries.length === 0) return null

  return (
    <section className="flex flex-col gap-4" aria-labelledby="home-countries-heading">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex max-w-xl flex-col gap-1">
          <h2 id="home-countries-heading" className="text-xl font-semibold">
            {m.home_countries_title()}
          </h2>
          <p className="text-sm text-pretty text-muted-foreground">{m.home_countries_lead()}</p>
        </div>
        <Link
          to="/{-$lang}/top"
          params={{ lang: getLangParam() }}
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          {m.home_countries_all()}
          <ArrowRight aria-hidden />
        </Link>
      </div>

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {entries.map((entry) => (
          <li key={entry.slug}>
            <TopEntryCard entry={entry} />
          </li>
        ))}
      </ul>
    </section>
  )
}
