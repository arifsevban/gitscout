import type { ReactNode } from "react"

import { step } from "@/features/scout/helpers/season-story-step"

export function SeasonStoryFacts({ children, index }: { children: ReactNode; index: number }) {
  return (
    <ul style={step(index)} className="flex flex-col gap-1 text-[17px] text-(--ink-soft)">
      {children}
    </ul>
  )
}
