import { Crown, Link2 } from "lucide-react"
import { cn } from "cn"

import { RarityChip } from "@/features/scout/components/RarityChip"
import type { Rarity } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"
import type { Locale } from "@/paraglide/runtime.js"

/** The owner first, then the three friends in the order they join; made-up names familiar in each language. */
const NAMES = {
  tr: ["Elif", "Can", "Naz", "Mert"],
  en: ["Mia", "Leo", "Emma", "Jack"]
} as const satisfies Record<Locale, readonly string[]>

/** Row height in rem; rows move by whole rows when the race reorders them. */
const ROW_REM = 3.25

type Member = {
  ovr: number
  rarity: Rarity
  /** Class that brings the row in: the owner at the start, friends one by one from the invite. */
  enter: string
  /** Bar length mid-month and at the end, as a share of the leader's. */
  mid: number
  end: number
  /** Rows to move when the table reorders: the third to join overtakes everyone. */
  shift: number
  isChampion?: boolean
}

/** A bronze card wins the month: activity, not rating, decides a league. */
const MEMBERS = [
  { ovr: 83, rarity: "gold", enter: "league-story-owner", mid: 0.62, end: 0.8, shift: 1 },
  { ovr: 91, rarity: "icon", enter: "league-story-join-1", mid: 0.5, end: 0.66, shift: 1 },
  {
    ovr: 64,
    rarity: "bronze",
    enter: "league-story-join-2",
    mid: 0.46,
    end: 0.96,
    shift: -2,
    isChampion: true
  },
  { ovr: 72, rarity: "silver", enter: "league-story-join-3", mid: 0.24, end: 0.4, shift: 0 }
] as const satisfies readonly Member[]

/**
 * A made-up league told as a short loop, in CSS only (see `.league-story` in the stylesheet): it is set
 * up, friends join from the invite link, the month's race reorders the table and the leader is crowned.
 * Decorative; the steps beside it say the same in words.
 */
export function HomeLeagueStory({ className }: { className?: string }) {
  const names = NAMES[getLocale()]
  return (
    <div aria-hidden className={cn("league-story w-full max-w-sm", className)}>
      <div className="surface relative overflow-hidden">
        <div className="flex items-baseline justify-between gap-3 border-b px-4 py-3">
          <span className="font-semibold">{m.league_preview_name()}</span>
          <span className="text-xs text-muted-foreground">{m.home_league_month()}</span>
        </div>

        <div className="relative" style={{ height: `${ROW_REM * MEMBERS.length}rem` }}>
          {MEMBERS.map((member, index) => (
            <div
              key={names[index]}
              className={cn(
                "league-story-move absolute inset-x-0 bg-card",
                // The one overtaking slides over the others instead of through them.
                "isChampion" in member && "z-10"
              )}
              style={{
                top: `${ROW_REM * index}rem`,
                height: `${ROW_REM}rem`,
                "--move": `${ROW_REM * member.shift}rem`
              }}
            >
              <div className={cn("flex h-full items-center gap-3 px-4", member.enter)}>
                <span className="relative flex size-8 shrink-0 items-center justify-center rounded-full bg-muted font-mono text-sm font-bold">
                  {names[index]?.charAt(0)}
                  {"isChampion" in member ? (
                    <Crown className="league-story-crown absolute -top-3 left-1/2 size-4 -translate-x-1/2 fill-github-star text-github-star" />
                  ) : null}
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <span className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="font-medium">{names[index]}</span>
                    {"isChampion" in member ? (
                      <span className="league-story-crown text-xs font-medium text-github-star">
                        {m.league_leader()}
                      </span>
                    ) : null}
                  </span>
                  <span className="h-1 overflow-hidden rounded-full bg-muted">
                    <span
                      className="league-story-bar block h-full w-full rounded-full bg-chart-home"
                      style={{ "--mid": member.mid, "--end": member.end }}
                    />
                  </span>
                </span>
                <RarityChip ovr={member.ovr} rarity={member.rarity} size="sm" />
              </div>
            </div>
          ))}
        </div>

        {/* The invite going out, between the owner and the first friend joining. */}
        <div className="league-story-invite pointer-events-none absolute inset-x-4 bottom-3 flex items-center gap-2 rounded-md border bg-popover px-3 py-2 text-xs text-popover-foreground opacity-0 shadow-lg">
          <Link2 className="size-3.5 shrink-0 text-muted-foreground" />
          <span className="truncate font-mono text-muted-foreground">gitscout.io/league/…</span>
          <span className="ms-auto shrink-0 font-medium">{m.home_league_invite_sent()}</span>
        </div>
      </div>
    </div>
  )
}
