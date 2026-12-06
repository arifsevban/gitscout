import { Link } from "@tanstack/react-router"
import { ArrowRight } from "lucide-react"

import { trackEvent } from "@/lib/analytics"
import { getLangParam } from "@/helpers/localized-url"

import { buttonVariants } from "@/components/ui/button"
import { number } from "@/features/scout/helpers/player-text"
import type { PlayerDetail, Rarity } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"

type ProfileCtaProps = {
  /** The profile being viewed: its rarity colours the count line and its ranking gives the player count. */
  player: Pick<PlayerDetail, "rarity" | "ranking">
  /** The signed-in visitor's login: they already have a card, so the box sends them to it. */
  viewerLogin: string | null
}

const FAN_RARITIES: Rarity[] = ["bronze", "silver", "gold", "icon"]

/**
 * The "get your card" box at the foot of a profile: the home hero's dots, with a
 * small fan of unrevealed cards in every rarity. It sends the visitor to the home page's form rather than
 * holding one; a signed-in visitor is sent to their own card. The duel page keeps the plain `GetYourCard` box.
 */
export function ProfileCta({ player, viewerLogin }: ProfileCtaProps) {
  const lang = getLangParam()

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
            {viewerLogin ? m.prompt_my_card_title() : m.cta_title()}
          </h2>
        </div>
        <p className="-mt-1 text-sm text-pretty text-muted-foreground">
          {viewerLogin ? m.prompt_my_card_lead() : m.prompt_your_card_lead()}
        </p>
        {viewerLogin ? (
          <Link
            to="/{-$lang}/u/$username"
            params={{ lang, username: viewerLogin }}
            onClick={() => trackEvent({ name: "cta_clicked", placement: "profile_my_card" })}
            className={buttonVariants({ size: "sm", className: "mt-auto self-end" })}
          >
            {m.prompt_my_card_cta()}
            <ArrowRight aria-hidden />
          </Link>
        ) : (
          <Link
            to="/{-$lang}"
            params={{ lang }}
            // The home page's form reads this, so the card it makes counts as this box's.
            state={{ cardFrom: "profile" }}
            onClick={() => trackEvent({ name: "cta_clicked", placement: "profile_get_card" })}
            className={buttonVariants({ size: "sm", className: "mt-auto self-end" })}
          >
            {m.prompt_your_card_cta()}
            <ArrowRight aria-hidden />
          </Link>
        )}
      </div>
    </section>
  )
}
