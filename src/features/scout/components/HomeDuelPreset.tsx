import { useState } from "react"

import { Shuffle } from "lucide-react"

import { DuelPresetRow } from "@/features/scout/components/DuelPresetRow"
import { useDuelPresets } from "@/features/scout/hooks/use-duel-presets"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

/**
 * One popular duel beside the home page's duel form. "Another duel" steps through this hour's set
 * already on the page, so it never asks the server again.
 */
export function HomeDuelPreset() {
  const { data } = useDuelPresets()
  const [index, setIndex] = useState(0)
  if (!data) return null

  // Like the home page's top 10: Türkiye in Turkish when there is any, the mixed list otherwise.
  const presets = getLocale() === "tr" && data.tr.length > 0 ? data.tr : data.world
  const preset = presets[index % presets.length]
  if (!preset) return null

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-muted-foreground">{m.home_duel_popular()}</h3>
        {presets.length > 1 ? (
          <button
            type="button"
            onClick={() => setIndex((current) => current + 1)}
            className="inline-flex min-h-6 items-center gap-1 rounded-sm px-1 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <Shuffle aria-hidden className="size-3.5" />
            {m.home_duel_next()}
          </button>
        ) : null}
      </div>
      <DuelPresetRow preset={preset} />
    </div>
  )
}
