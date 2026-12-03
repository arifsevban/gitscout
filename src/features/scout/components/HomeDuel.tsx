import { useState } from "react"

import { useNavigate } from "@tanstack/react-router"
import { Swords } from "lucide-react"
import { toast } from "sonner"

import { trackEvent } from "@/lib/analytics"
import { getLangParam } from "@/helpers/localized-url"

import { Button } from "@/components/ui/button"
import { HomeDuelPreset } from "@/features/scout/components/HomeDuelPreset"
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
 * The home page's invitation to a duel: two searches and one button. With both sides picked it opens
 * the duel; with one, the duel page with that card facing close rivals.
 */
export function HomeDuel() {
  const navigate = useNavigate()
  const addPlayer = useAddPlayer()
  const [left, setLeft] = useState<ListPlayer | null>(null)
  const [right, setRight] = useState<ListPlayer | null>(null)

  const setSide = (side: DuelSide, player: ListPlayer | null) =>
    side === "left" ? setLeft(player) : setRight(player)

  // Someone not on the list yet gets their card first, as on the duel page.
  const createFor = (side: DuelSide, username: string) => {
    addPlayer.mutate(username, {
      onSuccess: (player) => {
        trackEvent({ name: "card_requested", login: player.login })
        setSide(side, toListPlayer(player))
      },
      onError: (error) => toast.error(errorText(error))
    })
  }

  const compare = () => {
    const lang = getLangParam()
    if (left && right) {
      void navigate({
        to: "/{-$lang}/vs/$left/$right",
        params: { lang, left: left.login, right: right.login }
      })
      return
    }
    const picked = left ?? right
    void navigate({
      to: "/{-$lang}/vs",
      params: { lang },
      search: picked ? { left: picked.login } : {}
    })
  }

  const renderSearch = (side: DuelSide) => {
    const other = side === "left" ? right : left
    return (
      <div className="min-w-0">
        <label htmlFor={INPUT_IDS[side]} className="sr-only">
          {side === "left" ? m.home_duel_you_label() : m.home_duel_friend_label()}
        </label>
        <PlayerCombobox
          id={INPUT_IDS[side]}
          exclude={other ? [other.login] : []}
          value={side === "left" ? left : right}
          onChange={(player) => setSide(side, player)}
          onCreate={(username) => createFor(side, username)}
          isCreating={addPlayer.isPending}
          placeholder={side === "left" ? m.home_duel_you() : m.home_duel_friend()}
          contentClassName="min-w-72 data-[chips=true]:min-w-72"
          inputClassName="h-9 w-full"
          align={side === "right" ? "end" : "start"}
        />
      </div>
    )
  }

  return (
    <section
      className="grid items-center gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:gap-10"
      aria-labelledby="home-duel-heading"
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 id="home-duel-heading" className="text-xl font-semibold">
            {m.duel_title()}
          </h2>
          <p className="text-sm text-pretty text-muted-foreground">{m.home_duel_lead()}</p>
        </div>

        <form
          className="grid grid-cols-2 items-center gap-2 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto]"
          onSubmit={(event) => {
            event.preventDefault()
            compare()
          }}
        >
          {renderSearch("left")}
          <span
            aria-hidden
            className="font-mono text-xs font-bold text-muted-foreground max-sm:hidden"
          >
            VS
          </span>
          {renderSearch("right")}
          <Button type="submit" className="max-sm:col-span-2" disabled={addPlayer.isPending}>
            <Swords aria-hidden />
            {m.duel_button()}
          </Button>
        </form>
        <p className="sr-only" aria-live="polite">
          {addPlayer.isPending ? m.add_preparing() : null}
        </p>
      </div>

      <HomeDuelPreset />
    </section>
  )
}
