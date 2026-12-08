import { IdCard } from "lucide-react"
import { cn } from "cn"

import type { CardRequestSource } from "@/schemas/analytics.schema"

import { AddPlayerForm } from "@/features/scout/components/AddPlayerForm"
import { PromptCardHeading } from "@/features/scout/components/PromptCard"
import { RemoveCardLink } from "@/features/scout/components/RemoveCardLink"
import * as m from "@/paraglide/messages.js"

type GetYourCardProps = {
  /** The page it sits at the foot of, for the card request's analytics. */
  source: Extract<CardRequestSource, "duel">
  /** Sizes the box to the sections around it. */
  className?: string
}

/**
 * Asks a visitor who came in through a shared card or duel link to make their own card. It carries the profile
 * suggestion cards' icon heading, without their big corner icon, which would sit behind the form's button.
 * Below it, a link to the About page's removal answer for those who don't want to be listed.
 */
export function GetYourCard({ source, className }: GetYourCardProps) {
  return (
    <div className="flex flex-col items-center gap-3">
      <section
        aria-labelledby="get-your-card-heading"
        data-tone="card"
        className={cn(
          "prompt-card surface relative isolate mx-auto flex w-full max-w-xl flex-col gap-3 overflow-hidden p-5 active:bg-card",
          className
        )}
      >
        <div className="flex flex-col gap-2">
          <PromptCardHeading icon={IdCard} title={m.cta_title()} id="get-your-card-heading" />
          <p className="text-sm text-pretty text-muted-foreground">{m.cta_lead()}</p>
        </div>
        <AddPlayerForm source={source} compact />
      </section>
      <RemoveCardLink />
    </div>
  )
}
