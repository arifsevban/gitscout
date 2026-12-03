import { useRef, useState } from "react"

import { Link, useNavigate } from "@tanstack/react-router"
import { ArrowRight, Swords } from "lucide-react"
import { toast } from "sonner"

import { trackEvent } from "@/lib/analytics"
import { getLangParam } from "@/helpers/localized-url"

import { Button } from "@/components/ui/button"
import { PlayerCombobox } from "@/features/scout/components/PlayerCombobox"
import type { DuelSide } from "@/features/scout/helpers/duel"
import { errorText } from "@/features/scout/helpers/error-text"
import { toListPlayer } from "@/features/scout/helpers/list-player"
import { useAddPlayer } from "@/features/scout/hooks/use-add-player"
import type { ListPlayer } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"

const INPUT_IDS = { left: "home-duel-left", right: "home-duel-right" } as const satisfies Record<
  DuelSide,
  string
>

/**
 * The home page's invitation to a duel: copy on the left, two searches and one button on the right.
 * Two picks open the duel, one opens the duel page with close rivals.
 */
export function HomeDuel() {
  const navigate = useNavigate()
  const addPlayer = useAddPlayer()
  const [left, setLeft] = useState<ListPlayer | null>(null)
  const [right, setRight] = useState<ListPlayer | null>(null)
  const [creatingSide, setCreatingSide] = useState<DuelSide | null>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)

  // After a pick the next empty box takes focus; with both filled, the button does.
  const pick = (side: DuelSide, player: ListPlayer | null) => {
    const nextLeft = side === "left" ? player : left
    const nextRight = side === "right" ? player : right
    setLeft(nextLeft)
    setRight(nextRight)
    if (!player) return
    if (!nextLeft) focusInput("left")
    else if (!nextRight) focusInput("right")
    else requestAnimationFrame(() => buttonRef.current?.focus())
  }

  // Someone not on the list yet gets their card first, as on the duel page.
  const createFor = (side: DuelSide, username: string) => {
    setCreatingSide(side)
    addPlayer.mutate(username, {
      onSuccess: (player) => {
        trackEvent({ name: "card_requested", login: player.login })
        pick(side, toListPlayer(player))
      },
      onError: (error) => toast.error(errorText(error)),
      onSettled: () => setCreatingSide(null)
    })
  }

  const submit = () => {
    const lang = getLangParam()
    if (left && right) {
      void navigate({
        to: "/{-$lang}/vs/$left/$right",
        params: { lang, left: left.login, right: right.login }
      })
      return
    }
    const picked = left ?? right
    if (!picked) {
      focusInput("left")
      return
    }
    void navigate({ to: "/{-$lang}/vs", params: { lang }, search: { left: picked.login } })
  }

  const renderSearch = (side: DuelSide) => {
    const other = side === "left" ? right : left
    return (
      <div className="min-w-0">
        <label htmlFor={INPUT_IDS[side]} className="sr-only">
          {side === "left" ? m.home_duel_you_label() : m.home_duel_rival_label()}
        </label>
        <PlayerCombobox
          id={INPUT_IDS[side]}
          exclude={other ? [other.login] : []}
          value={side === "left" ? left : right}
          onChange={(player) => pick(side, player)}
          onCreate={(username) => createFor(side, username)}
          isCreating={creatingSide === side}
          placeholder={side === "left" ? m.home_duel_you() : m.home_duel_rival()}
          showTrigger={false}
          contentClassName="min-w-72 data-[chips=true]:min-w-72"
          inputClassName="h-10 w-full"
          align={side === "right" ? "end" : "start"}
        />
      </div>
    )
  }

  return (
    <section
      className="surface grid gap-5 p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-10"
      aria-labelledby="home-duel-heading"
    >
      <div className="flex flex-col gap-2">
        <h2
          id="home-duel-heading"
          className="font-mono text-xs font-semibold tracking-widest text-muted-foreground uppercase"
        >
          {m.duel_title()}
        </h2>
        <p className="max-w-md text-lg text-pretty">{m.home_duel_lead()}</p>
        <Link
          to="/{-$lang}/vs"
          params={{ lang: getLangParam() }}
          className="inline-flex items-center gap-1 self-start rounded-sm text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          {m.home_duel_open_page()}
          <ArrowRight aria-hidden className="size-3.5" />
        </Link>
      </div>

      <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto] sm:items-center sm:gap-3 lg:grid-cols-[13rem_auto_13rem_auto]">
        {renderSearch("left")}
        <div aria-hidden className="flex items-center gap-3 sm:block">
          <span className="h-px flex-1 bg-border sm:hidden" />
          <span className="font-mono text-xs font-bold text-muted-foreground">VS</span>
          <span className="h-px flex-1 bg-border sm:hidden" />
        </div>
        {renderSearch("right")}
        <Button
          ref={buttonRef}
          type="button"
          size="lg"
          className="max-sm:mt-1"
          onClick={submit}
          disabled={creatingSide !== null}
        >
          <Swords aria-hidden />
          {left && right
            ? m.duel_button()
            : left || right
              ? m.home_duel_find_rival()
              : m.duel_button()}
        </Button>
      </div>
      <p className="sr-only" aria-live="polite">
        {creatingSide ? m.add_preparing() : null}
      </p>
    </section>
  )
}

/** Not on touch: the keyboard would jump up over the page. */
function focusInput(side: DuelSide) {
  if (
    typeof window.matchMedia !== "function" ||
    !window.matchMedia("(hover: hover) and (pointer: fine)").matches
  ) {
    return
  }
  requestAnimationFrame(() => document.getElementById(INPUT_IDS[side])?.focus())
}
