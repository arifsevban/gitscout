import type { ReactNode } from "react"

import { step } from "@/features/scout/helpers/season-story-step"

export function SeasonStoryUnit({ children, index }: { children: ReactNode; index: number }) {
  return (
    <p style={step(index)} className="season-share-headline text-[clamp(1.75rem,9cqw,3rem)]">
      {children}
    </p>
  )
}
