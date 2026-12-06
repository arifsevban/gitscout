import { Link } from "@tanstack/react-router"
import { Swords } from "lucide-react"
import { cn } from "cn"

import { getLangParam } from "@/helpers/localized-url"

import {
  SUGGESTION_BUTTON,
  SUGGESTION_FOCUS_RING,
  SUGGESTION_ROW,
  SuggestionCard
} from "@/features/scout/components/SuggestionCard"
import type { ListPlayer } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"

type SimilarPlayersProps = {
  /** The profile being viewed; the duel buttons put them on the home side. */
  login: string
  players: ListPlayer[]
}

/**
 * A light "where to next" row: same-position developers with the closest score, each with a duel button.
 * Phones scroll the row sideways.
 */
export function SimilarPlayers({ login, players }: SimilarPlayersProps) {
  if (players.length === 0) return null
  const lang = getLangParam()

  return (
    <section aria-labelledby="similar-heading" className="flex min-w-0 flex-col gap-3">
      <h2 id="similar-heading" className="text-xl font-semibold">
        {m.similar_title()}
      </h2>
      <ul className={SUGGESTION_ROW}>
        {players.map((player) => (
          <SuggestionCard
            key={player.login}
            player={player}
            action={
              <Link
                to="/{-$lang}/vs/$left/$right"
                params={{ lang, left: login, right: player.login }}
                aria-label={m.similar_duel({ name: player.name })}
                className={cn(SUGGESTION_BUTTON, SUGGESTION_FOCUS_RING)}
              >
                <Swords aria-hidden className="size-4" />
                {m.similar_duel_short()}
              </Link>
            }
          />
        ))}
      </ul>
    </section>
  )
}
