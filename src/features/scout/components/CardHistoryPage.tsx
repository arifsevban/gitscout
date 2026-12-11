import { useQuery } from "@tanstack/react-query"
import { History } from "lucide-react"
import { cn } from "cn"

import { historyYears, yearCardPending } from "@/helpers/year-end"

import { useStartGithubLogin, useViewer } from "@/hooks/use-viewer"

import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { playerQueryOptions } from "@/features/scout/api/players.queries"
import { PageHeader } from "@/features/scout/components/PageHeader"
import { PlayerCard } from "@/features/scout/components/PlayerCard"
import { errorText } from "@/features/scout/helpers/error-text"
import { useMyYearCards } from "@/features/scout/hooks/use-year-cards"
import type { PlayerDetail } from "@/features/scout/types/player.types"
import type { YearCard } from "@/features/scout/types/year-card.types"
import * as m from "@/paraglide/messages.js"

/**
 * The signed-in person's card, one per year, as it stood when each year ended. The live card leads, so the
 * page is never empty; until the first year is kept, an empty slot of the card's size stands next to it.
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
        <Shelf login={viewer.login} />
      ) : (
        <SignedOut />
      )}
    </main>
  )
}

function SignedOut() {
  // Comes back to this page after GitHub, not to the profile.
  const signIn = useStartGithubLogin("history", "history")
  return (
    <section className="surface flex max-w-md flex-col items-start gap-4 p-6">
      <p className="text-sm text-balance text-muted-foreground">{m.history_signed_out()}</p>
      <Button onClick={() => signIn.mutate()} disabled={signIn.isPending}>
        {m.account_login()}
      </Button>
      {signIn.isError ? (
        <p role="alert" className="text-sm text-balance text-destructive">
          {errorText(signIn.error)}
        </p>
      ) : null}
    </section>
  )
}

function Shelf({ login }: { login: string }) {
  const { data: cards, isPending } = useMyYearCards()
  const live = useQuery(playerQueryOptions(login))

  if (isPending || live.isPending) return <Skeleton className="h-120 w-80 rounded-[28px]" />

  const byYear = new Map((cards ?? []).map((card) => [card.year, card]))
  const now = new Date()
  return (
    <ol className="flex flex-wrap justify-center gap-x-8 gap-y-10 sm:justify-start">
      {live.data ? (
        <li className="flex flex-col items-center gap-3">
          <LiveCard player={live.data} />
        </li>
      ) : null}
      {historyYears(now).map((year) => {
        const kept = byYear.get(year)
        // A year that ended without a card (the account joined later) is left out rather than shown empty.
        if (!kept && !yearCardPending(year, now)) return null
        return (
          <li key={year} className="flex flex-col items-center gap-3">
            {kept ? <KeptCard card={kept} /> : <EmptySlot year={year} />}
          </li>
        )
      })}
    </ol>
  )
}

/** Today's card, drawn as it will be kept: without the special-day looks or a chosen team face. */
function LiveCard({ player }: { player: PlayerDetail }) {
  const {
    birthdayToday: _birthday,
    womensDayToday: _womensDay,
    cardFace: _cardFace,
    ...card
  } = player
  return (
    <>
      <PlayerCard player={card} />
      <p className="flex items-center gap-2 font-mono text-sm">
        <span aria-hidden className="size-2 rounded-full bg-emerald-500" />
        <span className="font-semibold">{m.history_live()}</span>
        <span className="text-muted-foreground">
          {m.history_rank({ rank: player.ranking.overall })}
        </span>
      </p>
    </>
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
