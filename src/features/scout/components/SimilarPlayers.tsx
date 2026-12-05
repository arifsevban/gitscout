import { Link } from "@tanstack/react-router"
import { Swords } from "lucide-react"
import { cn } from "cn"

import { avatarSrc } from "@/helpers/avatar-src"
import { getLangParam } from "@/helpers/localized-url"

import { RarityChip } from "@/features/scout/components/RarityChip"
import { titleText } from "@/features/scout/helpers/player-text"
import type { ListPlayer } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"

type SimilarPlayersProps = {
  /** The profile being viewed; the duel buttons put them on the home side. */
  login: string
  players: ListPlayer[]
}

const FOCUS_RING = "outline-none focus-visible:ring-[3px] focus-visible:ring-ring"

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
      <ul className="relative -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0 lg:pb-0">
        {players.map((player) => (
          <li
            key={player.login}
            className="surface flex w-72 shrink-0 snap-start flex-col gap-3 p-3 lg:w-auto"
          >
            <Link
              to="/{-$lang}/u/$username"
              params={{ lang, username: player.login }}
              className={cn("flex min-w-0 flex-1 items-center gap-3 rounded-md", FOCUS_RING)}
            >
              <img
                src={avatarSrc(player.avatarUrl, 40)}
                alt=""
                width={40}
                height={40}
                loading="lazy"
                className="size-10 shrink-0 rounded-full bg-muted"
              />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-medium">{player.name}</span>
                <span className="truncate text-xs text-muted-foreground">
                  {titleText(player.title)}
                </span>
              </span>
              <RarityChip ovr={player.ovr} rarity={player.rarity} />
            </Link>
            <div className="flex items-center justify-between gap-2 border-t pt-3">
              <span className="truncate text-xs text-muted-foreground">{player.login}</span>
              <Link
                to="/{-$lang}/vs/$left/$right"
                params={{ lang, left: login, right: player.login }}
                aria-label={m.similar_duel({ name: player.name })}
                className={cn(
                  "inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-md border px-3 text-sm font-medium transition-colors hover:bg-muted",
                  FOCUS_RING
                )}
              >
                <Swords aria-hidden className="size-4" />
                {m.similar_duel_short()}
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
