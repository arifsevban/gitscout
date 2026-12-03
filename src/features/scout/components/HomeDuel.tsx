import { useRef, useState } from "react"

import { Link, useNavigate } from "@tanstack/react-router"
import { Swords } from "lucide-react"
import { toast } from "sonner"

import { trackEvent } from "@/lib/analytics"
import { avatarSrc } from "@/helpers/avatar-src"
import { getLangParam } from "@/helpers/localized-url"

import { Button } from "@/components/ui/button"
import { PlayerCombobox } from "@/features/scout/components/PlayerCombobox"
import type { DuelSide } from "@/features/scout/helpers/duel"
import { errorText } from "@/features/scout/helpers/error-text"
import { toListPlayer } from "@/features/scout/helpers/list-player"
import { useAddPlayer } from "@/features/scout/hooks/use-add-player"
import { useDuelPresets } from "@/features/scout/hooks/use-duel-presets"
import type { ListPlayer } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

const INPUT_IDS = { left: "home-duel-left", right: "home-duel-right" } as const satisfies Record<
  DuelSide,
  string
>

const POPULAR_COUNT = 3

/**
 * The home page's invitation to a duel: two searches and one button in a single band. Two picks open
 * the duel, one opens the duel page with close rivals; a few popular duels sit underneath as links.
 */
export function HomeDuel() {
  const navigate = useNavigate()
  const addPlayer = useAddPlayer()
  const { data: presets } = useDuelPresets()
  const [left, setLeft] = useState<ListPlayer | null>(null)
  const [right, setRight] = useState<ListPlayer | null>(null)
  const [creatingSide, setCreatingSide] = useState<DuelSide | null>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)

  const popular = presets
    ? (getLocale() === "tr" && presets.tr.length > 0 ? presets.tr : presets.world).slice(
        0,
        POPULAR_COUNT
      )
    : []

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
    <section className="surface flex flex-col gap-4 p-5 sm:p-6" aria-labelledby="home-duel-heading">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 id="home-duel-heading" className="text-xl font-semibold">
          {m.duel_title()}
        </h2>
        <p className="font-mono text-sm text-muted-foreground">{m.home_duel_lead()}</p>
      </div>

      <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto] sm:items-center sm:gap-3">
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

      {popular.length > 0 ? (
        <div className="-mx-5 flex items-center gap-x-4 overflow-x-auto px-5 text-sm sm:mx-0 sm:flex-wrap sm:gap-y-2 sm:overflow-visible sm:px-0">
          <span className="shrink-0 text-muted-foreground">{m.home_duel_popular()}</span>
          {popular.map(({ left: a, right: b }) => (
            <Link
              key={`${a.login}-${b.login}`}
              to="/{-$lang}/vs/$left/$right"
              params={{ lang: getLangParam(), left: a.login, right: b.login }}
              aria-label={m.duel_presets_open({ left: a.name, right: b.name })}
              className="inline-flex shrink-0 items-center gap-2 rounded-sm text-foreground/80 outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <span aria-hidden className="flex -space-x-1.5">
                {[a, b].map((player) => (
                  <img
                    key={player.login}
                    src={avatarSrc(player.avatarUrl, 40)}
                    alt=""
                    width={20}
                    height={20}
                    loading="lazy"
                    className="size-5 rounded-full bg-muted ring-2 ring-card"
                  />
                ))}
              </span>
              <span aria-hidden className="whitespace-nowrap">
                {firstName(a.name)} <span className="text-muted-foreground">vs</span>{" "}
                {firstName(b.name)}
              </span>
            </Link>
          ))}
        </div>
      ) : null}
    </section>
  )
}

/** Short enough for a one-line list; logins without spaces stay whole. */
function firstName(name: string) {
  return name.split(" ")[0] ?? name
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
