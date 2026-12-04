import { Link } from "@tanstack/react-router"
import { cn } from "cn"

import type { CardRequestSource } from "@/schemas/analytics.schema"

import { getLangParam } from "@/helpers/localized-url"

import { AddPlayerForm } from "@/features/scout/components/AddPlayerForm"
import * as m from "@/paraglide/messages.js"

type GetYourCardProps = {
  /** The page it sits at the foot of, for the card request's analytics. */
  source: Extract<CardRequestSource, "profile" | "duel">
  /** Sizes the box to the sections around it. */
  className?: string
}

/**
 * Paylaşılan kart ya da kapışma linkiyle gelen ziyaretçiye kendi kartını çıkarma çağrısı.
 * Altında, listede olmak istemeyenler için Hakkında sayfasındaki kaldırma maddesine giden bağlantı var.
 */
export function GetYourCard({ source, className }: GetYourCardProps) {
  return (
    <div className="flex flex-col items-center gap-3">
      <section
        aria-labelledby="get-your-card-heading"
        className={cn("surface mx-auto flex w-full max-w-xl flex-col gap-3 p-5", className)}
      >
        <div className="flex flex-col gap-1">
          <h2 id="get-your-card-heading" className="text-lg font-semibold">
            {m.cta_title()}
          </h2>
          <p className="text-sm text-pretty text-muted-foreground">{m.cta_lead()}</p>
        </div>
        <AddPlayerForm source={source} compact />
      </section>
      <Link
        to="/{-$lang}/about"
        params={{ lang: getLangParam() }}
        hash="remove-card"
        className="inline-flex min-h-6 items-center rounded-sm text-xs text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-[3px] focus-visible:ring-ring"
      >
        {m.remove_card_link()}
      </Link>
    </div>
  )
}
