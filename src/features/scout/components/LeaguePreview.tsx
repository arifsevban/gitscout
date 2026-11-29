import { Crown } from "lucide-react"
import { cn } from "cn"

import { RarityChip } from "@/features/scout/components/RarityChip"
import type { Rarity } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"
import type { Locale } from "@/paraglide/runtime.js"

type Sample = { ovr: number; rarity: Rarity; points: number }

/** Two women and two men, with names familiar in each language. */
const NAMES = {
  tr: ["Elif", "Can", "Naz", "Mert"],
  en: ["Mia", "Leo", "Emma", "Jack"]
} as const satisfies Record<Locale, readonly string[]>

/** Made-up people: the leader has a bronze card, since a month's work can beat a higher rating. */
const SAMPLES = [
  { ovr: 64, rarity: "bronze", points: 214 },
  { ovr: 91, rarity: "icon", points: 187 },
  { ovr: 83, rarity: "gold", points: 171 },
  { ovr: 72, rarity: "silver", points: 122 }
] as const satisfies readonly Sample[]

/** The top three around the leader: second on the left, third on the right, like a podium. */
const PODIUM = [
  { index: 1, className: "-me-5 mt-9 -rotate-8" },
  { index: 0, className: "z-10" },
  { index: 2, className: "-ms-5 mt-9 rotate-8" }
] as const

/** What a league looks like, for people who haven't seen one: a podium of cards over a short table. */
export function LeaguePreview({ className }: { className?: string }) {
  const max = SAMPLES[0].points
  const names = NAMES[getLocale()]
  return (
    <div aria-hidden className={cn("flex w-full max-w-sm flex-col items-center", className)}>
      <div className="relative flex justify-center pt-6">
        {PODIUM.map(({ index, className: pose }) => (
          <PodiumCard
            key={index}
            name={names[index]}
            sample={SAMPLES[index]}
            isLeader={index === 0}
            className={pose}
          />
        ))}
      </div>
      <div className="surface relative z-20 -mt-6 w-full overflow-hidden">
        <div className="flex items-baseline justify-between gap-3 border-b px-4 py-3">
          <span className="font-semibold">{m.league_preview_name()}</span>
          <span className="text-xs text-muted-foreground">{m.league_preview_label()}</span>
        </div>
        <div className="flex flex-col divide-y">
          {SAMPLES.map((sample, index) => (
            <div key={names[index]} className="flex items-center gap-3 px-4 py-2.5">
              <span className="w-3 shrink-0 font-mono text-sm text-muted-foreground tabular-nums">
                {index + 1}
              </span>
              <Initial name={names[index] ?? ""} className="size-8 bg-muted text-sm" />
              <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                <span className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="font-medium">{names[index]}</span>
                  <span className="font-mono font-semibold tabular-nums">{sample.points}</span>
                </span>
                <span className="h-1 overflow-hidden rounded-full bg-muted">
                  <span
                    className="block h-full rounded-full bg-chart-home"
                    style={{ width: `${(sample.points / max) * 100}%` }}
                  />
                </span>
              </span>
              <RarityChip ovr={sample.ovr} rarity={sample.rarity} size="sm" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

type PodiumCardProps = { name: string; sample: Sample; isLeader: boolean; className: string }

function PodiumCard({ name, sample, isLeader, className }: PodiumCardProps) {
  return (
    <div data-rarity={sample.rarity} className={cn("relative", className)}>
      {isLeader ? (
        <>
          <div className="scout-card-glow pointer-events-none absolute -inset-5" />
          <Crown className="absolute -top-6 left-1/2 size-6 -translate-x-1/2 fill-github-star text-github-star" />
        </>
      ) : null}
      <div className={cn("scout-card relative rounded-xl p-1", isLeader ? "w-32" : "w-28")}>
        <div
          className={cn(
            "scout-card-inner relative flex flex-col items-center gap-2 rounded-lg px-2 pt-4",
            isLeader ? "pb-11" : "pb-9"
          )}
        >
          <div className="scout-card-texture pointer-events-none absolute inset-0 rounded-lg" />
          <span className="scout-card-accent relative font-mono text-3xl leading-none font-bold tracking-tighter tabular-nums">
            {sample.ovr}
          </span>
          <Initial
            name={name}
            className={cn("scout-card-avatar relative text-lg", isLeader ? "size-14" : "size-12")}
          />
          <span className="relative text-sm font-semibold">{name}</span>
        </div>
      </div>
    </div>
  )
}

/** A letter instead of a face, so no real person stands in the example. */
function Initial({ name, className }: { name: string; className: string }) {
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full font-mono font-bold",
        className
      )}
    >
      {name.charAt(0)}
    </span>
  )
}
