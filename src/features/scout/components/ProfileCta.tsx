import { Link } from "@tanstack/react-router"

import { getLangParam } from "@/helpers/localized-url"

import { AddPlayerForm } from "@/features/scout/components/AddPlayerForm"
import { number } from "@/features/scout/helpers/player-text"
import type { PlayerDetail, Rarity } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"

type ProfileCtaProps = {
  /** The profile being viewed: its rarity tints the band and its ranking gives the player count. */
  player: Pick<PlayerDetail, "rarity" | "ranking">
}

const FAN_RARITIES: Rarity[] = ["bronze", "silver", "gold", "icon"]

/**
 * The "get your card" band at the foot of a profile: the home hero's glow in the viewed card's tier, with a
 * fan of unrevealed cards in every rarity. The duel page keeps the plain `GetYourCard` box.
 */
export function ProfileCta({ player }: ProfileCtaProps) {
  return (
    <div className="flex flex-col items-center gap-3">
      <section
        aria-labelledby="get-your-card-heading"
        data-rarity={player.rarity}
        className="cta-band relative isolate w-full overflow-hidden rounded-xl border"
      >
        <div className="grid items-center gap-8 p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-12 lg:p-10">
          <div className="flex max-w-xl flex-col gap-5">
            <div className="flex flex-col gap-2">
              <p className="font-mono text-xs font-medium tracking-wide text-(--tier)">
                {m.cta_band_count({ total: number(player.ranking.total) })}
              </p>
              <h2
                id="get-your-card-heading"
                className="font-display text-3xl font-semibold tracking-tight sm:text-4xl"
              >
                {m.cta_title()}
              </h2>
              <p className="text-pretty text-muted-foreground">{m.cta_lead()}</p>
            </div>
            <AddPlayerForm source="profile" compact />
          </div>
          <div aria-hidden className="relative hidden h-48 w-80 sm:block lg:me-4">
            {FAN_RARITIES.map((rarity, index) => (
              <div
                key={rarity}
                data-rarity={rarity}
                className="cta-fan-card scout-card absolute top-4 left-1/2 rounded-lg p-1"
                style={{ "--fan-index": index - 1.5 }}
              >
                <div className="scout-card-inner flex h-36 w-24 flex-col justify-between rounded-md p-2.5">
                  <span className="text-2xl leading-none font-bold">?</span>
                  <span className="flex flex-col gap-1">
                    <span className="h-1 w-3/4 rounded-full bg-(--card-line) opacity-40" />
                    <span className="h-1 w-1/2 rounded-full bg-(--card-line) opacity-40" />
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
      <Link
        to="/{-$lang}/about"
        params={{ lang: getLangParam() }}
        hash="remove-card"
        className="inline-flex min-h-6 items-center rounded-sm text-xs text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-[3px] focus-visible:ring-ring"
      >
        {m.remove_card_link()}
      </Link>
    </div>
  )
}
