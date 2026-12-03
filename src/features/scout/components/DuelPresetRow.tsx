import { Link } from "@tanstack/react-router"
import { cn } from "cn"

import { avatarSrc } from "@/helpers/avatar-src"
import { getLangParam } from "@/helpers/localized-url"

import { fitCardName } from "@/features/scout/helpers/card-name"
import type { DuelPreset } from "@/features/scout/helpers/duel-presets"
import type { ListPlayer } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"

/** A match: two small cards in their rarity colors, face to face. On hover they step toward each other. */
export function DuelPresetRow({ preset: { left, right } }: { preset: DuelPreset }) {
  return (
    <Link
      to="/{-$lang}/vs/$left/$right"
      params={{ lang: getLangParam(), left: left.login, right: right.login }}
      aria-label={m.duel_presets_open({ left: left.name, right: right.name })}
      className="surface group grid w-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 p-3.5 transition-colors outline-none hover:bg-muted/40 focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      <PresetCard player={left} className="group-hover:translate-x-1" />
      <span aria-hidden className="font-mono text-xs font-bold text-muted-foreground">
        VS
      </span>
      <PresetCard player={right} className="group-hover:-translate-x-1" />
    </Link>
  )
}

function PresetCard({ player, className }: { player: ListPlayer; className: string }) {
  return (
    <span
      aria-hidden
      data-rarity={player.rarity}
      className={cn(
        "scout-card flex min-w-0 rounded-xl p-1 transition-transform duration-300 ease-(--ease-out)",
        className
      )}
    >
      <span className="scout-card-inner flex w-full min-w-0 flex-col items-center gap-1.5 rounded-lg px-2 py-3">
        <img
          src={avatarSrc(player.avatarUrl, 48)}
          alt=""
          width={48}
          height={48}
          loading="lazy"
          className="size-12 rounded-full bg-muted"
        />
        <span className="w-full truncate text-center text-xs font-semibold">
          {fitCardName(player.name, "mini")}
        </span>
        <span className="font-mono text-lg leading-none font-bold tabular-nums">{player.ovr}</span>
      </span>
    </span>
  )
}
