import { Link } from "@tanstack/react-router"
import { History } from "lucide-react"
import { cn } from "cn"

import { getLangParam } from "@/helpers/localized-url"

import { useViewer } from "@/hooks/use-viewer"

import { buttonVariants } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { PageHeader } from "@/features/scout/components/PageHeader"
import { PlayerCard } from "@/features/scout/components/PlayerCard"
import { historyYears } from "@/features/scout/helpers/year-end"
import { useMyYearCards } from "@/features/scout/hooks/use-year-cards"
import type { YearCard } from "@/features/scout/types/year-card.types"
import * as m from "@/paraglide/messages.js"

/**
 * The signed-in person's card, one per year, as it stood when each year ended. A year not kept yet shows an
 * empty slot of the card's size, so the shelf already has its shape.
 */
export function CardHistoryPage() {
  const { data: viewer, isPending } = useViewer()

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-4 pt-6 pb-20 outline-none sm:px-6"
    >
      <PageHeader title={m.history_title()}>
        <p className="max-w-md text-balance text-muted-foreground">{m.history_lead()}</p>
      </PageHeader>
      {isPending ? (
        <Skeleton className="h-120 w-80 rounded-[28px]" />
      ) : viewer ? (
        <Shelf />
      ) : (
        <SignedOut />
      )}
    </main>
  )
}

function SignedOut() {
  const lang = getLangParam()
  return (
    <section className="surface flex max-w-md flex-col items-start gap-4 p-6">
      <p className="text-sm text-balance text-muted-foreground">{m.history_signed_out()}</p>
      <Link to="/{-$lang}/login" params={{ lang }} className={buttonVariants()}>
        {m.account_login()}
      </Link>
    </section>
  )
}

function Shelf() {
  const { data: cards, isPending } = useMyYearCards()

  if (isPending) return <Skeleton className="h-120 w-80 rounded-[28px]" />

  const byYear = new Map((cards ?? []).map((card) => [card.year, card]))
  return (
    <ol className="flex flex-wrap justify-center gap-x-8 gap-y-10 sm:justify-start">
      {historyYears(new Date()).map((year) => {
        const kept = byYear.get(year)
        return (
          <li key={year} className="flex flex-col items-center gap-3">
            {kept ? <KeptCard card={kept} /> : <EmptySlot year={year} />}
          </li>
        )
      })}
    </ol>
  )
}

function KeptCard({ card }: { card: YearCard }) {
  return (
    <>
      <PlayerCard player={card.card} />
      <p className="flex items-baseline gap-2 font-mono text-sm">
        <span className="font-semibold">{card.year}</span>
        <span className="text-muted-foreground">{m.history_rank({ rank: card.rank })}</span>
      </p>
    </>
  )
}

function EmptySlot({ year }: { year: number }) {
  return (
    <>
      <div
        className={cn(
          "flex h-120 w-80 flex-col items-center justify-center gap-4 rounded-[28px] border-2 border-dashed border-border p-8 text-center",
          "max-[351px]:[zoom:0.9]"
        )}
      >
        <History aria-hidden className="size-8 text-muted-foreground" />
        <p className="font-mono text-5xl font-semibold tracking-tight text-muted-foreground/70">
          {year}
        </p>
        <p className="text-sm text-balance text-muted-foreground">
          {m.history_slot_pending({ year: String(year) })}
        </p>
      </div>
    </>
  )
}
