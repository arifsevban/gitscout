import { LocateFixed, Search } from "lucide-react"

import { useViewer } from "@/hooks/use-viewer"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { AddPlayerForm } from "@/features/scout/components/AddPlayerForm"
import { CountryFilterMenu } from "@/features/scout/components/CountryFilterMenu"
import { DailyBest } from "@/features/scout/components/DailyBest"
import { EmptyLeaderboard } from "@/features/scout/components/EmptyLeaderboard"
import { LanguageFilterMenu } from "@/features/scout/components/LanguageFilterMenu"
import { LeaderboardColumnsMenu } from "@/features/scout/components/LeaderboardColumnsMenu"
import { LeaderboardFilters } from "@/features/scout/components/LeaderboardFilters"
import { LeaderboardResultStatus } from "@/features/scout/components/LeaderboardResultStatus"
import { LeaderboardSkeleton } from "@/features/scout/components/LeaderboardSkeleton"
import { LeaderboardTable } from "@/features/scout/components/LeaderboardTable"
import { PageBackdrop } from "@/features/scout/components/PageBackdrop"
import { PageHeader } from "@/features/scout/components/PageHeader"
import { RarityFilterChips } from "@/features/scout/components/RarityFilterChips"
import { RoleFilterMenu } from "@/features/scout/components/RoleFilterMenu"
import { TeamCardHint } from "@/features/scout/components/TeamCardHint"
import { number } from "@/features/scout/helpers/player-text"
import { useLeaderboardSearch } from "@/features/scout/hooks/use-leaderboard-search"
import { useLeaderboardSlice } from "@/features/scout/hooks/use-leaderboard-slice"
import { LEADERBOARD_PAGE_SIZE } from "@/features/scout/schemas/leaderboard-search.schema"
import * as m from "@/paraglide/messages.js"

export function LeaderboardPage() {
  const { data, isPlaceholderData } = useLeaderboardSlice()
  const { search, filters, extraColumns, hiddenColumns, update, clearFilters } =
    useLeaderboardSearch()
  const { data: viewer } = useViewer()
  // The route loader fills the cache before the first render, so this only shows on an unexpected miss.
  if (!data) return <LeaderboardSkeleton />

  const { slice, facets, dailyBest } = data
  const query = search.q ?? ""
  const remaining = slice.matched - slice.players.length
  const hasFilters =
    filters.positions.length > 0 ||
    filters.rarities.length > 0 ||
    filters.country !== undefined ||
    filters.language !== undefined ||
    filters.star ||
    filters.verified ||
    filters.hallOfFame ||
    filters.team
  // The search keeps the overall rank, so searching one's own name shows where one stands.
  const showMyRank = viewer && query === "" && !hasFilters

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 pt-6 pb-20 outline-none sm:px-6"
    >
      <PageBackdrop />
      <PageHeader title={m.leaderboard_title()}>
        {facets.total > 0 ? (
          <p className="max-w-prose font-mono text-balance text-muted-foreground">
            {m.leaderboard_lead({ total: number(facets.total) })}
          </p>
        ) : null}
      </PageHeader>

      <DailyBest slots={dailyBest} />

      {facets.total > 0 ? (
        <div className="flex flex-col gap-3">
          {/* On narrow screens search takes its own line and the filters scroll sideways in one row below it. */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
            <div className="relative w-full sm:w-64 sm:shrink-0">
              <Search
                aria-hidden
                className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                type="search"
                value={query}
                onChange={(event) => update({ q: event.target.value || undefined })}
                placeholder={m.search_placeholder()}
                aria-label={m.search_label()}
                className="h-8 bg-card ps-8"
              />
            </div>
            <div className="-mx-4 -my-1 flex items-center gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:flex-1 sm:flex-wrap sm:overflow-visible sm:px-0">
              <RoleFilterMenu facets={facets} />
              <CountryFilterMenu facets={facets} />
              <LanguageFilterMenu facets={facets} />
              <LeaderboardFilters facets={facets} />
              {hasFilters || query !== "" ? (
                <Button
                  variant="link"
                  size="sm"
                  className="px-1 text-muted-foreground hover:text-foreground"
                  onClick={clearFilters}
                >
                  {m.filter_clear()}
                </Button>
              ) : null}
              {/* A view setting, not a filter: kept apart at the far end. */}
              <div className="ms-auto shrink-0">
                <LeaderboardColumnsMenu />
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <RarityFilterChips counts={facets.rarityCounts} />
            <div className="flex items-center gap-3">
              {showMyRank ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => update({ q: viewer.login }, "leaderboard_my_rank")}
                >
                  <LocateFixed aria-hidden />
                  {m.leaderboard_my_rank()}
                </Button>
              ) : null}
              <LeaderboardResultStatus matched={slice.matched} total={facets.total} />
            </div>
          </div>
          {filters.team ? <TeamCardHint /> : null}
        </div>
      ) : null}

      {facets.total === 0 ? (
        <EmptyLeaderboard>
          <div className="mt-2 w-full max-w-sm text-start">
            <AddPlayerForm source="leaderboard" compact />
          </div>
        </EmptyLeaderboard>
      ) : slice.matched === 0 && query !== "" && !hasFilters ? (
        // Nothing matched the name alone: the person may not have a card yet, so offer to make it here.
        <div className="surface flex flex-col items-center gap-4 px-4 py-8 text-center">
          <div className="flex flex-col gap-1">
            <p className="font-medium text-balance">{m.leaderboard_search_empty({ query })}</p>
            <p className="text-sm text-balance text-muted-foreground">
              {m.leaderboard_search_empty_hint()}
            </p>
          </div>
          <div className="w-full max-w-sm text-start">
            <AddPlayerForm
              key={query}
              source="leaderboard"
              defaultUsername={query}
              submitLabel={m.leaderboard_search_submit()}
              compact
            />
          </div>
          <Button variant="link" size="sm" onClick={() => update({ q: undefined })}>
            {m.leaderboard_search_clear()}
          </Button>
        </div>
      ) : slice.matched === 0 ? (
        <div className="surface flex flex-col items-center gap-2 px-4 py-8 text-center">
          <p className="text-sm text-balance text-muted-foreground">{m.filter_empty()}</p>
          <Button variant="link" size="sm" onClick={clearFilters}>
            {m.filter_clear()}
          </Button>
        </div>
      ) : (
        <>
          {/* Dimmed while the next page loads; the previous rows stay so the table doesn't jump. */}
          <div
            aria-busy={isPlaceholderData}
            className={isPlaceholderData ? "opacity-60 transition-opacity" : "transition-opacity"}
          >
            <LeaderboardTable
              players={slice.players}
              manualSorting
              extraColumns={extraColumns}
              hiddenColumns={hiddenColumns}
              language={filters.language}
            />
          </div>
          {remaining > 0 ? (
            <div className="flex flex-col items-center gap-2">
              <Button
                variant="outline"
                onClick={() => update({ limit: search.limit + LEADERBOARD_PAGE_SIZE })}
              >
                {m.leaderboard_show_more({ count: Math.min(remaining, LEADERBOARD_PAGE_SIZE) })}
              </Button>
              <p className="text-xs text-balance text-muted-foreground">
                {m.leaderboard_shown({
                  shown: number(slice.players.length),
                  total: number(slice.matched)
                })}
              </p>
            </div>
          ) : null}
        </>
      )}
    </main>
  )
}
