import { Link } from "@tanstack/react-router"

import { avatarSrc } from "@/helpers/avatar-src"
import { getLangParam } from "@/helpers/localized-url"

import { RarityChip } from "@/features/scout/components/RarityChip"
import { TopIcon } from "@/features/scout/components/TopIcon"
import { number } from "@/features/scout/helpers/player-text"
import { topName } from "@/features/scout/helpers/top-text"
import type { TopEntry } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"

/** A country or language with its own top page: name, how many developers, and its number one. */
export function TopEntryCard({ entry }: { entry: TopEntry }) {
  const { leader } = entry
  return (
    <Link
      to="/{-$lang}/top/$country"
      params={{ lang: getLangParam(), country: entry.slug }}
      className="surface card-lift flex flex-col gap-4 p-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      <span className="flex items-center gap-2">
        <TopIcon subject={entry} flagClassName="h-4" languageClassName="size-5" />
        <span className="text-lg font-semibold">{topName(entry)}</span>
        <span className="ms-auto text-sm text-muted-foreground">
          {m.top_count({ count: number(entry.total) })}
        </span>
      </span>
      <span className="flex items-center gap-3">
        <img
          src={avatarSrc(leader.avatarUrl, 32)}
          alt=""
          width={32}
          height={32}
          loading="lazy"
          className="size-8 shrink-0 rounded-full bg-muted"
        />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-xs text-muted-foreground">{m.top_leader()}</span>
          <span className="truncate text-sm font-medium">{leader.name}</span>
        </span>
        <RarityChip ovr={leader.ovr} rarity={leader.rarity} />
      </span>
    </Link>
  )
}
