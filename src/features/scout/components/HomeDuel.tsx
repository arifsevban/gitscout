import { useRef, useState } from "react"

import { Link, useNavigate } from "@tanstack/react-router"
import { Swords } from "lucide-react"
import { cn } from "cn"
import { toast } from "sonner"

import { trackEvent } from "@/lib/analytics"
import { avatarSrc } from "@/helpers/avatar-src"
import { getLangParam } from "@/helpers/localized-url"

import { Button } from "@/components/ui/button"
import { PlayerCombobox } from "@/features/scout/components/PlayerCombobox"
import { RarityChip } from "@/features/scout/components/RarityChip"
import { STAT_TIER_TEXT } from "@/features/scout/constants/stat-tier.constants"
import { pickShowcaseDuel } from "@/features/scout/helpers/duel"
import type { Duel, DuelSide } from "@/features/scout/helpers/duel"
import { errorText } from "@/features/scout/helpers/error-text"
import { toListPlayer } from "@/features/scout/helpers/list-player"
import { statLabel, statShort } from "@/features/scout/helpers/player-text"
import { statTier } from "@/features/scout/helpers/stat-tier"
import { useAddPlayer } from "@/features/scout/hooks/use-add-player"
import type { ListPlayer } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"

const INPUT_ID = "home-duel-search"

type HomeDuelProps = {
  /** The top of the list; the sample duel is picked from it, so the section needs no request of its own. */
  players: ListPlayer[]
}

/**
 * The home page's invitation to a duel: one search that finds you a close rival, beside a sample duel
 * from the top of the list that plays its six rounds out. Hidden when the list has fewer than two players.
 */
export function HomeDuel({ players }: HomeDuelProps) {
  const showcase = pickShowcaseDuel(players)
  if (!showcase) return null

  return (
    // A panel of the home "play" pair: the subgrid lines its demo, text and action up with the league's.
    <section
      className="row-span-3 grid grid-rows-subgrid gap-4"
      aria-labelledby="home-duel-heading"
    >
      <SampleDuel {...showcase} />
      <div className="flex flex-col gap-1">
        <h2 id="home-duel-heading" className="text-xl font-semibold">
          {m.duel_title()}
        </h2>
        <p className="text-sm text-pretty text-muted-foreground">{m.home_duel_lead()}</p>
      </div>
      <RivalSearch />
    </section>
  )
}

/** One pick opens the duel page with close rivals; someone not on the list gets their card first. */
function RivalSearch() {
  const navigate = useNavigate()
  const addPlayer = useAddPlayer()
  const [player, setPlayer] = useState<ListPlayer | null>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)

  const pick = (next: ListPlayer | null) => {
    setPlayer(next)
    if (next) requestAnimationFrame(() => buttonRef.current?.focus())
  }

  const create = (username: string) => {
    addPlayer.mutate(username, {
      onSuccess: (created) => {
        trackEvent({ name: "card_requested", login: created.login })
        pick(toListPlayer(created))
      },
      onError: (error) => toast.error(errorText(error))
    })
  }

  const submit = () => {
    if (!player) {
      document.getElementById(INPUT_ID)?.focus()
      return
    }
    void navigate({
      to: "/{-$lang}/vs",
      params: { lang: getLangParam() },
      search: { left: player.login }
    })
  }

  return (
    <div className="flex flex-col gap-2 self-end sm:flex-row">
      <label htmlFor={INPUT_ID} className="sr-only">
        {m.home_duel_you_label()}
      </label>
      <div className="min-w-0 sm:flex-1">
        <PlayerCombobox
          id={INPUT_ID}
          value={player}
          onChange={pick}
          onCreate={create}
          isCreating={addPlayer.isPending}
          placeholder={m.home_duel_you()}
          showTrigger={false}
          contentClassName="min-w-72 data-[chips=true]:min-w-72"
          inputClassName="h-10 w-full"
        />
      </div>
      <Button
        ref={buttonRef}
        type="button"
        size="lg"
        onClick={submit}
        disabled={addPlayer.isPending}
      >
        <Swords aria-hidden />
        {m.home_duel_find_rival()}
      </Button>
      <p className="sr-only" aria-live="polite">
        {addPlayer.isPending ? m.add_preparing() : null}
      </p>
    </div>
  )
}

type SampleDuelProps = { left: ListPlayer; right: ListPlayer; duel: Duel }

/**
 * Rounds come in one by one on a loop driven by one clock on the box (see `.home-duel-clock`), so
 * every part fades out together before the next loop. Reduced motion shows the result. The whole box
 * opens this duel.
 */
function SampleDuel({ left, right, duel }: SampleDuelProps) {
  return (
    <Link
      to="/{-$lang}/vs/$left/$right"
      params={{ lang: getLangParam(), left: left.login, right: right.login }}
      aria-label={m.home_duel_sample_label({ left: left.name, right: right.name })}
      className="home-duel-clock surface flex h-full w-full flex-col justify-center gap-4 p-5 transition-colors outline-none hover:border-foreground/20 focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      <div
        aria-hidden
        className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3"
      >
        <Side player={left} side="left" wins={duel.winner === "left"} />
        <span className="home-duel-score font-mono text-lg font-bold tabular-nums">
          {duel.score.left}
          <span className="px-1 text-muted-foreground">–</span>
          {duel.score.right}
        </span>
        <Side player={right} side="right" wins={duel.winner === "right"} />
      </div>
      <ul aria-hidden className="flex flex-col gap-2">
        {duel.rounds.map((round, index) => (
          <li
            key={round.key}
            style={{ "--round": index }}
            title={statLabel(round.key)}
            className="home-duel-round grid grid-cols-[2rem_1fr_2.5rem_1fr_2rem] items-center gap-2 text-sm"
          >
            <Value value={round.left} wins={round.winner === "left"} side="left" />
            <Bar value={round.left} wins={round.winner === "left"} side="left" />
            <span className="text-center font-mono text-[11px] text-muted-foreground uppercase">
              {statShort(round.key)}
            </span>
            <Bar value={round.right} wins={round.winner === "right"} side="right" />
            <Value value={round.right} wins={round.winner === "right"} side="right" />
          </li>
        ))}
      </ul>
    </Link>
  )
}

function Side({ player, side, wins }: { player: ListPlayer; side: DuelSide; wins: boolean }) {
  return (
    <span
      className={cn(
        "flex min-w-0 items-center gap-2",
        side === "right" && "flex-row-reverse text-right"
      )}
    >
      <span className="relative shrink-0">
        <img
          src={avatarSrc(player.avatarUrl, 36)}
          alt=""
          width={36}
          height={36}
          loading="lazy"
          className="size-9 rounded-full bg-muted"
        />
        {/* Only the ring comes and goes; the avatar itself stays for the whole loop. */}
        {wins ? (
          <span className="home-duel-winner absolute inset-0 rounded-full ring-2 ring-foreground ring-offset-2 ring-offset-card" />
        ) : null}
      </span>
      <span className="flex min-w-0 flex-col gap-1">
        <span className="truncate text-sm font-medium">{player.name}</span>
        <span className={cn("flex", side === "right" && "justify-end")}>
          <RarityChip ovr={player.ovr} rarity={player.rarity} size="sm" />
        </span>
      </span>
    </span>
  )
}

function Value({ value, wins, side }: { value: number; wins: boolean; side: DuelSide }) {
  return (
    <span
      className={cn(
        "font-mono tabular-nums",
        side === "left" ? "text-left" : "text-right",
        wins ? "font-semibold" : "opacity-50",
        STAT_TIER_TEXT[statTier(value)]
      )}
    >
      {value}
    </span>
  )
}

function Bar({ value, wins, side }: { value: number; wins: boolean; side: DuelSide }) {
  return (
    <span
      className={cn(
        "flex h-1.5 overflow-hidden rounded-full bg-muted",
        side === "left" && "justify-end"
      )}
    >
      <span
        className={cn("h-full rounded-full", wins ? "bg-foreground" : "bg-muted-foreground/40")}
        style={{ width: `${barWidth(value)}%` }}
      />
    </span>
  )
}

/** Top-list stats sit in the 90s; the bar starts at 50 so the gaps between them are visible. */
function barWidth(value: number): number {
  return Math.min(100, Math.max(4, (value - 50) * 2))
}
