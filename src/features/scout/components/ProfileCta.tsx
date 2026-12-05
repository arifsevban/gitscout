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
 * The "get your card" box at the foot of a profile: the home hero's glow in the viewed card's tier, with a
 * small fan of unrevealed cards in every rarity. The duel page keeps the plain `GetYourCard` box.
 */
export function ProfileCta({ player }: ProfileCtaProps) {
  return (
    <section
      aria-labelledby="get-your-card-heading"
      data-rarity={player.rarity}
      className="cta-band relative isolate flex w-full flex-1 flex-col overflow-hidden rounded-xl border"
    >
      <div className="flex flex-1 flex-col gap-4 p-5">
        {/* A small fan of unrevealed cards in the corner; the copy keeps clear of it. */}
        <div aria-hidden className="absolute top-5 right-9 h-16 w-12">
          {FAN_RARITIES.map((rarity, index) => (
            <div
              key={rarity}
              data-rarity={rarity}
              className="cta-fan-card scout-card absolute top-0 left-1/2 rounded-md p-0.5"
              style={{ "--fan-index": index - 1.5 }}
            >
              <div className="scout-card-inner grid h-14 w-10 place-items-center rounded-[5px] text-sm font-bold">
                ?
              </div>
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-1.5 pe-24">
          <p className="font-mono text-xs font-medium text-(--tier)">
            {m.cta_band_count({ total: number(player.ranking.total) })}
          </p>
          <h2
            id="get-your-card-heading"
            className="font-display text-2xl font-semibold tracking-tight"
          >
            {m.cta_title()}
          </h2>
        </div>
        <p className="-mt-1 text-sm text-pretty text-muted-foreground">{m.cta_lead()}</p>
        <div className="mt-auto">
          <AddPlayerForm source="profile" compact />
        </div>
      </div>
    </section>
  )
}
