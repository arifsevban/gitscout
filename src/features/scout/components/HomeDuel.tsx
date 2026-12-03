import { Link, useNavigate } from "@tanstack/react-router"
import { ArrowRight } from "lucide-react"
import { toast } from "sonner"

import { trackEvent } from "@/lib/analytics"
import { getLangParam } from "@/helpers/localized-url"

import { buttonVariants } from "@/components/ui/button"
import { DuelPresets } from "@/features/scout/components/DuelPresets"
import { PlayerCombobox } from "@/features/scout/components/PlayerCombobox"
import { errorText } from "@/features/scout/helpers/error-text"
import { useAddPlayer } from "@/features/scout/hooks/use-add-player"
import * as m from "@/paraglide/messages.js"

const HOME_PRESETS = 3

/**
 * The home page's invitation to a duel: picking one developer opens the duel page with that card
 * already on the left, facing close rivals; a few popular duels open with one click.
 */
export function HomeDuel() {
  const navigate = useNavigate()
  const addPlayer = useAddPlayer()

  const openWith = (login: string) =>
    void navigate({ to: "/{-$lang}/vs", params: { lang: getLangParam() }, search: { left: login } })

  // Someone not on the list yet gets their card first, as on the duel page.
  const createAndOpen = (username: string) => {
    addPlayer.mutate(username, {
      onSuccess: (player) => {
        trackEvent({ name: "card_requested", login: player.login })
        openWith(player.login)
      },
      onError: (error) => toast.error(errorText(error))
    })
  }

  return (
    <section className="flex flex-col gap-5" aria-labelledby="home-duel-heading">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex max-w-xl flex-col gap-1">
          <h2 id="home-duel-heading" className="text-xl font-semibold">
            {m.duel_title()}
          </h2>
          <p className="text-sm text-pretty text-muted-foreground">{m.home_duel_lead()}</p>
        </div>
        <Link
          to="/{-$lang}/vs"
          params={{ lang: getLangParam() }}
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          {m.home_duel_open()}
          <ArrowRight aria-hidden />
        </Link>
      </div>

      <div className="flex max-w-sm flex-col gap-2">
        <label htmlFor="home-duel-search" className="sr-only">
          {m.home_duel_search_label()}
        </label>
        <PlayerCombobox
          id="home-duel-search"
          value={null}
          onChange={(player) => {
            if (player) openWith(player.login)
          }}
          onCreate={createAndOpen}
          isCreating={addPlayer.isPending}
          placeholder={m.duel_placeholder()}
          contentClassName="min-w-80 data-[chips=true]:min-w-80"
          inputClassName="w-full"
        />
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {addPlayer.isPending ? m.add_preparing() : m.duel_missing()}
        </p>
      </div>

      <DuelPresets limit={HOME_PRESETS} headingLevel="h3" className="max-w-none" />
    </section>
  )
}
