import { cn } from "cn"

import { PlayerCombobox } from "@/features/scout/components/PlayerCombobox"
import type { DuelSide } from "@/features/scout/helpers/duel"
import type { ListPlayer } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"

type DuelSideSearchProps = {
  id: string
  /** As on the duel page: the left side is blue, the right one orange. */
  side: DuelSide
  label: string
  player: ListPlayer | null
  /** Logins the search leaves out (the other side). */
  exclude: readonly string[]
  onChange: (player: ListPlayer | null) => void
  onCreate: (username: string) => void
  isCreating: boolean
  autoFocus?: boolean
}

/** One side's label and search box; it stays in place while the stage opens below it. */
export function DuelSideSearch({
  id,
  side,
  label,
  player,
  exclude,
  onChange,
  onCreate,
  isCreating,
  autoFocus
}: DuelSideSearchProps) {
  const isHome = side === "left"
  return (
    <div className="min-w-0">
      <label
        htmlFor={id}
        className={cn(
          "mb-1.5 flex items-center gap-1.5 font-mono text-[11px] font-semibold tracking-wider uppercase sm:text-xs",
          isHome ? "text-chart-home" : "text-chart-away"
        )}
      >
        <span
          aria-hidden
          className={cn("size-1.5 rounded-full", isHome ? "bg-chart-home" : "bg-chart-away")}
        />
        {label}
      </label>
      {/* Only the box carries the transition name: it has the duel page's size, so it slides unscaled. */}
      <div
        className={
          isHome
            ? "lg:[view-transition-name:duel-picker-left]"
            : "lg:[view-transition-name:duel-picker-right]"
        }
      >
        <PlayerCombobox
          id={id}
          exclude={exclude}
          value={player}
          onChange={onChange}
          onCreate={onCreate}
          isCreating={isCreating}
          autoFocus={autoFocus}
          placeholder={m.duel_placeholder()}
          // The list is anchored to the box; keep the component's `data-chips` rule from shrinking it.
          contentClassName="min-w-80 data-[chips=true]:min-w-80"
          inputClassName="w-full"
          align={side === "right" ? "end" : "start"}
        />
      </div>
    </div>
  )
}
