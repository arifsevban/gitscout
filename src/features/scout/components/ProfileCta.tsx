import { Link } from "@tanstack/react-router"
import { ArrowRight, IdCard } from "lucide-react"

import { trackEvent } from "@/lib/analytics"
import { getLangParam } from "@/helpers/localized-url"

import { PROMPT_ACTION_CLASS, PromptCard } from "@/features/scout/components/PromptCard"
import { number } from "@/features/scout/helpers/player-text"
import type { PlayerDetail } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"

type ProfileCtaProps = {
  /** The profile being viewed: its ranking gives the player count. */
  player: Pick<PlayerDetail, "ranking">
  /** The signed-in visitor's login: they already have a card, so the box sends them to it. */
  viewerLogin: string | null
  className?: string
}

/**
 * The "get your card" card at the foot of a profile, drawn like the suggestion cards beside it. It sends the
 * visitor to the home page's form rather than holding one; a signed-in visitor is sent to their own card.
 */
export function ProfileCta({ player, viewerLogin, className }: ProfileCtaProps) {
  const lang = getLangParam()

  if (viewerLogin) {
    return (
      <PromptCard
        tone="card"
        icon={IdCard}
        title={m.prompt_my_card_title()}
        text={m.prompt_my_card_lead()}
        headingId="get-your-card-heading"
        className={className}
      >
        <Link
          to="/{-$lang}/u/$username"
          params={{ lang, username: viewerLogin }}
          onClick={() => trackEvent({ name: "cta_clicked", placement: "profile_my_card" })}
          className={PROMPT_ACTION_CLASS}
        >
          {m.prompt_my_card_cta()}
          <ArrowRight aria-hidden />
        </Link>
      </PromptCard>
    )
  }

  return (
    <PromptCard
      tone="card"
      icon={IdCard}
      title={m.cta_title()}
      text={m.prompt_your_card_count_lead({ total: number(player.ranking.total) })}
      headingId="get-your-card-heading"
      className={className}
    >
      <Link
        to="/{-$lang}"
        params={{ lang }}
        // The home page's form reads this, so the card it makes counts as this box's.
        state={{ cardFrom: "profile" }}
        onClick={() => trackEvent({ name: "cta_clicked", placement: "profile_get_card" })}
        className={PROMPT_ACTION_CLASS}
      >
        {m.prompt_your_card_cta()}
        <ArrowRight aria-hidden />
      </Link>
    </PromptCard>
  )
}
