import { nextRarity, rarityFloor } from "@/features/scout/helpers/next-rarity"
import { rarityLabel } from "@/features/scout/helpers/player-text"
import * as m from "@/paraglide/messages.js"

/** Steps drawn in the bar: the last three points before the next tier and the one that reaches it. */
const STEPS = 4

type NextRarityProgressProps = {
  ovr: number
  /** The owner sees the goal however far it is; a visitor only when it's close. */
  always?: boolean
}

/** "2 points to Silver" under the card; nothing when there is no next tier, or for visitors while it's far. */
export function NextRarityProgress({ ovr, always = false }: NextRarityProgressProps) {
  const next = nextRarity(ovr, { always })
  if (!next) return null
  const done = STEPS - next.left
  const floor = rarityFloor(ovr)
  // A far goal fills one bar by how much of the tier is behind; a near one counts the last points in steps.
  const share = Math.round(((ovr - floor) / (next.min - floor)) * 100)

  return (
    <div
      data-rarity={next.rarity}
      className="surface flex w-full max-w-80 flex-col gap-2 px-4 py-3 text-sm"
    >
      <div className="flex items-baseline justify-between gap-3">
        <span className="font-medium">
          {m.next_rarity_left({ points: next.left, rarity: rarityLabel(next.rarity) })}
        </span>
        <span aria-hidden className="font-mono text-xs text-muted-foreground tabular-nums">
          {ovr} / {next.min}
        </span>
      </div>
      {next.left > STEPS ? (
        <div aria-hidden className="h-1.5 overflow-hidden rounded-full bg-muted">
          <span
            className="block h-full rounded-full"
            style={{ width: `${share}%`, background: "var(--frame-2)" }}
          />
        </div>
      ) : (
        <div aria-hidden className="grid grid-cols-4 gap-1">
          {Array.from({ length: STEPS }, (_, index) => (
            <span
              key={index}
              className="h-1.5 rounded-full bg-muted"
              style={index < done ? { background: "var(--frame-2)" } : undefined}
            />
          ))}
        </div>
      )}
    </div>
  )
}
