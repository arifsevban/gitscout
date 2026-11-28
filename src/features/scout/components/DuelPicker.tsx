import { useState } from "react"

import { getRouteApi, useNavigate, useRouter } from "@tanstack/react-router"
import { Dices, Swords } from "lucide-react"
import { cn } from "cn"
import { toast } from "sonner"

import { trackEvent } from "@/lib/analytics"
import { getLangParam } from "@/helpers/localized-url"

import { useViewer } from "@/hooks/use-viewer"

import { Button } from "@/components/ui/button"
import { DuelPresets } from "@/features/scout/components/DuelPresets"
import { DuelSideSearch } from "@/features/scout/components/DuelSideSearch"
import { DuelStage } from "@/features/scout/components/DuelStage"
import { PageHeader } from "@/features/scout/components/PageHeader"
import { DUEL_FLIP_MS, DUEL_REVEAL_HOLD_MS } from "@/features/scout/constants/duel-picker.constants"
import type { DuelSide } from "@/features/scout/helpers/duel"
import { errorText } from "@/features/scout/helpers/error-text"
import { toListPlayer } from "@/features/scout/helpers/list-player"
import { useAddPlayer } from "@/features/scout/hooks/use-add-player"
import { usePlayersByLogin } from "@/features/scout/hooks/use-players-by-login"
import { usePrefetchPlayer } from "@/features/scout/hooks/use-prefetch-player"
import { useRandomPlayer } from "@/features/scout/hooks/use-random-player"
import type { ListPlayer } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"

const routeApi = getRouteApi("/{-$lang}/vs/")

const INPUT_IDS = { left: "duel-left", right: "duel-right" } as const satisfies Record<
  DuelSide,
  string
>

/**
 * The duel page before both sides are picked. It opens with two searches and popular duels, no card
 * slots; the first pick opens the stage with that card facing close rivals, the second opens the duel.
 */
export function DuelPicker() {
  const search = routeApi.useSearch()
  // `?left=` comes from a profile's "Duel" button; the route loader prefetches that player.
  const { data: preselected } = usePlayersByLogin(search.left ? [search.left] : [])
  const { data: viewer } = useViewer()
  const { data: viewerPlayers } = usePlayersByLogin(viewer ? [viewer.login] : [])
  const randomPlayer = useRandomPlayer()
  const addPlayer = useAddPlayer()
  const challenger = search.challenge === 1 ? (preselected?.[0] ?? null) : null
  const navigate = useNavigate()
  const router = useRouter()
  const prefetchPlayer = usePrefetchPlayer()
  const [isOpening, setIsOpening] = useState(false)
  const [preselectedLogin] = useState(() => preselected?.[0]?.login)
  const [left, setLeft] = useState<ListPlayer | null>(() => preselected?.[0] ?? null)
  const [right, setRight] = useState<ListPlayer | null>(null)
  const isStarted = left !== null || right !== null
  const own = viewerPlayers?.[0]
  const canPickOwn =
    own !== undefined && left?.login !== own.login && right?.login !== own.login && !isOpening

  const open = (nextLeft: ListPlayer | null, nextRight: ListPlayer | null) => {
    setLeft(nextLeft)
    setRight(nextRight)
    if (!nextLeft || !nextRight || nextLeft.login === nextRight.login) return false
    const target = {
      to: "/{-$lang}/vs/$left/$right",
      params: { lang: getLangParam(), left: nextLeft.login, right: nextRight.login }
    } as const
    // Loading starts right away but the jump does not wait for it: the card turns, its stats stay
    // readable for a moment, then the page opens. A failed load opens too; that page shows the error.
    setIsOpening(true)
    void router
      .preloadRoute(target)
      .catch((error: unknown) => console.error("Could not preload the duel", error))
    window.setTimeout(
      () =>
        void navigate({
          ...target,
          viewTransition: true,
          state: (previous) => ({ ...previous, duelTransition: true })
        }),
      flipDuration() + DUEL_REVEAL_HOLD_MS
    )
    return true
  }

  const choose = (side: DuelSide, player: ListPlayer | null) => {
    // A card being prepared or drawn lands on the sides as they were; a pick meanwhile would be lost.
    if (isOpening || addPlayer.isPending || randomPlayer.isPending) return
    const nextLeft = side === "left" ? player : left
    const nextRight = side === "right" ? player : right
    if (player) prefetchPlayer(player.login)
    if (open(nextLeft, nextRight)) return
    // The search moves to the other side. Not on touch: the keyboard would cover the suggested rivals.
    const missing = nextLeft ? (nextRight ? null : "right") : "left"
    if (player && missing && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      requestAnimationFrame(() =>
        document.getElementById(INPUT_IDS[missing])?.focus({ preventScroll: true })
      )
    }
  }

  /** Someone not on the list yet gets their card first, then joins the duel. */
  const createAndChoose = (side: DuelSide, username: string) => {
    addPlayer.mutate(username, {
      onSuccess: (player) => {
        trackEvent({ name: "card_requested", login: player.login })
        choose(side, toListPlayer(player))
      },
      onError: (error) => toast.error(errorText(error))
    })
  }

  /** Fills the empty sides with random players from the server; a picked side stays. */
  const pickRandom = async () => {
    const draw = (other: ListPlayer | null) =>
      randomPlayer.mutateAsync(
        other ? { exclude: [other.login], ovr: other.ovrExact } : { exclude: [] }
      )
    try {
      const nextLeft = left ?? (await draw(right))
      const nextRight = right ?? (await draw(nextLeft))
      open(nextLeft, nextRight)
    } catch {
      toast.error(m.error_generic())
    }
  }

  const renderSearch = (side: DuelSide) => {
    const other = side === "left" ? right : left
    return (
      <DuelSideSearch
        id={INPUT_IDS[side]}
        side={side}
        label={side === "left" ? m.duel_home() : m.duel_away()}
        player={side === "left" ? left : right}
        exclude={other ? [other.login] : []}
        onChange={(player) => choose(side, player)}
        onCreate={(username) => createAndChoose(side, username)}
        isCreating={addPlayer.isPending}
        autoFocus={side === "right" && preselectedLogin !== undefined}
      />
    )
  }

  const actions = (className?: string) => (
    <div className={cn("flex flex-wrap justify-center gap-2", className)}>
      {canPickOwn ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => choose(left ? "right" : "left", own)}
        >
          {m.duel_own_card()}
        </Button>
      ) : null}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => void pickRandom()}
        disabled={isOpening || randomPlayer.isPending || addPlayer.isPending}
      >
        <Dices aria-hidden />
        {isStarted ? m.duel_random_rival() : m.duel_random()}
      </Button>
    </div>
  )

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 overflow-x-clip px-4 pt-6 pb-20 outline-none sm:px-6"
    >
      {/* One line, like the duel page: searches and cards start at the same height on both. As there, phones
          keep it for screen readers only, unless a challenge link has to say who is asking. */}
      <PageHeader
        className={cn(!challenger && "max-lg:sr-only")}
        title={challenger ? m.challenge_title({ name: challenger.name }) : m.duel_lead()}
        align="center"
      />

      <div className="flex flex-col gap-2 lg:gap-3">
        <div className="grid grid-cols-2 items-end gap-3 lg:grid-cols-[20rem_8rem_20rem] lg:justify-center lg:gap-4">
          {renderSearch("left")}
          <span aria-hidden className="flex justify-center max-lg:hidden">
            <Swords
              strokeWidth={1.75}
              className={cn("size-8 text-foreground", isOpening && "animate-pulse")}
            />
          </span>
          {renderSearch("right")}
        </div>

        {isStarted ? (
          <DuelStage
            left={left}
            right={right}
            preselectedLogin={preselectedLogin}
            isChallenge={challenger !== null}
            inputIds={INPUT_IDS}
            onPick={choose}
            action={actions()}
          />
        ) : null}

        <div className="mt-2 flex flex-col items-center gap-3">
          {actions(isStarted ? "lg:hidden" : undefined)}
          <p className="text-center text-sm text-balance text-muted-foreground" aria-live="polite">
            {addPlayer.isPending
              ? m.add_preparing()
              : isOpening
                ? m.duel_preparing()
                : isStarted && !challenger
                  ? m.duel_rivals_hint()
                  : m.duel_missing()}
          </p>
        </div>
      </div>

      <DuelPresets />
    </main>
  )
}

/** Reduced motion shows the card face up at once, so there is nothing to wait for. */
function flipDuration() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : DUEL_FLIP_MS
}
