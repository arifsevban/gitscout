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
    <section
      aria-labelledby="get-your-card-heading"
      data-rarity={player.rarity}
      className="cta-band relative isolate flex w-full flex-col overflow-hidden rounded-xl border"
    >
      <div className="flex flex-1 flex-col gap-8 p-6 sm:p-8">
        <div className="flex flex-col gap-5">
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
        <div aria-hidden className="relative mx-auto mt-auto hidden h-48 w-80 sm:block">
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
  )
}
