import type { ReactNode } from "react"

import { step } from "@/features/scout/helpers/season-story-step"

export function SeasonStoryEyebrow({ children, index }: { children: ReactNode; index: number }) {
  return (
    <p style={step(index)} className="font-mono text-base font-semibold text-(--mark)">
      {children}
    </p>
  )
}
