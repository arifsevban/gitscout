import { Link } from "@tanstack/react-router"
import { ArrowRight, Snowflake } from "lucide-react"

import { RECAP_YEAR } from "@/constants/recap.constants"

import { getLangParam } from "@/helpers/localized-url"

import * as m from "@/paraglide/messages.js"

/** December's announcement above the hero title; sits in the space the title already leaves above it. */
export function HeroRecapPill() {
  return (
    <Link
      to="/{-$lang}/recap"
      params={{ lang: getLangParam() }}
      state={{ recapEntry: "hero" }}
      className="group inline-flex items-center gap-2 self-start rounded-full bg-card py-1 ps-1 pe-3 text-sm ring-1 ring-border transition-colors outline-none hover:ring-foreground/30 focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">
        <Snowflake aria-hidden className="size-3" />
        {m.nav_new()}
      </span>
      {m.home_recap_pill({ year: RECAP_YEAR })}
      <ArrowRight
        aria-hidden
        className="size-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground motion-reduce:transition-none"
      />
    </Link>
  )
}
