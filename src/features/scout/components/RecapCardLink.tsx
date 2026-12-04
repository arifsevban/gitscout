import { Link } from "@tanstack/react-router"
import { ArrowRight, Snowflake } from "lucide-react"

import { RECAP_YEAR } from "@/constants/recap.constants"

import { getLangParam } from "@/helpers/localized-url"

import * as m from "@/paraglide/messages.js"

/** The card page's way into the year's recap: a whole-row link under the actions while December runs. */
export function RecapCardLink({ login }: { login: string }) {
  return (
    <Link
      to="/{-$lang}/u/$username/recap"
      params={{ lang: getLangParam(), username: login }}
      className="group flex w-full max-w-80 items-center gap-3 rounded-xl bg-card p-3 ring-1 ring-border transition-colors outline-none hover:ring-foreground/30 focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground">
        <Snowflake aria-hidden className="size-4" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-sm font-semibold">{m.card_recap_title({ year: RECAP_YEAR })}</span>
        <span className="text-xs text-pretty text-muted-foreground">{m.card_recap_lead()}</span>
      </span>
      <span className="inline-flex shrink-0 items-center gap-1 font-mono text-xs text-muted-foreground group-hover:text-foreground">
        {m.card_recap_watch()}
        <ArrowRight
          aria-hidden
          className="size-3.5 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
        />
      </span>
    </Link>
  )
}
