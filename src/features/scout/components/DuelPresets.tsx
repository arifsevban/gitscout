import { useState } from "react"
import type { ReactNode } from "react"

import { Shuffle } from "lucide-react"
import { cn } from "cn"

import { DuelPresetRow } from "@/features/scout/components/DuelPresetRow"
import { useDuelPresets } from "@/features/scout/hooks/use-duel-presets"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

type PresetView = "tr" | "world"

/**
 * Popüler kapışmalar: aynı alan ve kart türünden eşleşmeler arasından iki tarafının profiline en çok
 * bakılan altısı. Tek tıkla kapışmayı açar.
 */
export function DuelPresets() {
  // Undefined is this hour's set, prefetched by the route; "shuffle" asks the server for a new random one.
  const [seed, setSeed] = useState<number | undefined>(undefined)
  const [selectedView, setSelectedView] = useState<PresetView>("tr")
  const { data } = useDuelPresets(seed)
  if (!data) return null

  // Like the home page's top 10: Türkiye by default in Turkish, the mixed list in English.
  const canSwitch = getLocale() === "tr" && data.tr.length > 0
  const view: PresetView = canSwitch ? selectedView : "world"
  const presets = data[view]
  if (presets.length === 0) return null

  const reshuffle = () => setSeed(Math.floor(Math.random() * 2 ** 31))

  return (
    <section
      className="mx-auto flex w-full max-w-240 flex-col gap-3"
      aria-labelledby="duel-presets-heading"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="duel-presets-heading" className="text-base font-semibold">
          {m.duel_presets_title()}
        </h2>
        <div className="flex items-center gap-1">
          {canSwitch ? (
            <div
              role="group"
              aria-label={m.duel_presets_switch_label()}
              className="flex items-center"
            >
              <TextButton pressed={view === "tr"} onClick={() => setSelectedView("tr")}>
                {m.home_top_tr()}
              </TextButton>
              <span aria-hidden className="text-muted-foreground">
                ·
              </span>
              <TextButton pressed={view === "world"} onClick={() => setSelectedView("world")}>
                {m.home_top_world()}
              </TextButton>
              <span aria-hidden className="ps-1 text-muted-foreground">
                ·
              </span>
            </div>
          ) : null}
          <TextButton onClick={reshuffle}>
            <Shuffle aria-hidden className="size-3.5" />
            {m.duel_presets_shuffle()}
          </TextButton>
        </div>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4">
        {presets.map((preset) => (
          <li key={`${preset.left.login}-${preset.right.login}`} className="flex">
            <DuelPresetRow preset={preset} />
          </li>
        ))}
      </ul>
    </section>
  )
}

type TextButtonProps = {
  /** Verilirse açma/kapama düğmesidir (`aria-pressed`). */
  pressed?: boolean
  onClick: () => void
  children: ReactNode
}

function TextButton({ pressed, onClick, children }: TextButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        "inline-flex min-h-6 items-center gap-1 rounded-sm px-1 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
        pressed ? "font-semibold text-foreground" : "text-muted-foreground hover:text-foreground"
      )}
    >
      {children}
    </button>
  )
}
