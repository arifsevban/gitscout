import type { ReactNode } from "react"

import { Link } from "@tanstack/react-router"
import { ArrowRight, Trophy, Users } from "lucide-react"
import type { LucideIcon } from "lucide-react"

import { getLangParam } from "@/helpers/localized-url"

import { useViewer } from "@/hooks/use-viewer"

import { buttonVariants } from "@/components/ui/button"
import { PlayerCardMedium } from "@/features/scout/components/PlayerCardMedium"
import { sameLogin } from "@/features/scout/helpers/same-login"
import type { ListPlayer } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"

type DreamTeamSectionProps = {
  /** Whose profile this is. */
  owner: { login: string; name: string }
  /** The owner's picks in order; empty when they haven't picked any. */
  players: ListPlayer[]
}

/**
 * The profile owner's dream team as medium cards, each opening that player's profile; hidden with no picks.
 * The prompts to build one and to start a league are `DreamTeamPrompts`, at the foot of the page.
 */
export function DreamTeamSection({ owner, players }: DreamTeamSectionProps) {
  if (players.length === 0) return null

  return (
    <section aria-labelledby="dream-team-heading" className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 id="dream-team-heading" className="text-xl font-semibold">
          {m.dream_team_title()}
        </h2>
        <p className="text-sm text-pretty text-muted-foreground">
          {m.dream_team_lead({ name: owner.name })}
        </p>
      </div>

      {/* Phones: one row that scrolls sideways and snaps per card, like "Recently added"; the next card
          peeks in so the swipe is obvious. Wide screens: all five side by side. */}
      <ol className="relative -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-5 lg:overflow-visible lg:px-0 lg:pb-0">
        {players.map((player) => (
          <li key={player.login} className="w-40 shrink-0 snap-start lg:w-auto">
            <Link
              to="/{-$lang}/u/$username"
              params={{ lang: getLangParam(), username: player.login }}
              aria-label={m.duel_open_card({ name: player.name })}
              className="card-lift block rounded-2xl outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
            >
              <PlayerCardMedium player={player} />
            </Link>
          </li>
        ))}
      </ol>
    </section>
  )
}

type DreamTeamPromptsProps = {
  /** Whose profile this is. */
  owner: { login: string }
  /** Whether the owner has picked a dream team; then the owner isn't asked to build one. */
  hasDreamTeam: boolean
}

/**
 * Two small cards for the page foot: build a dream team (worded for the owner or for a visitor building
 * their own) and the friend league intro. An owner who already has a team only sees the league.
 */
export function DreamTeamPrompts({ owner, hasDreamTeam }: DreamTeamPromptsProps) {
  // Who is viewing is only known in the browser; the server-rendered page is the same for everyone.
  const { data: viewer } = useViewer()
  const isOwner = sameLogin(viewer?.login, owner.login)
  const lang = getLangParam()

  return (
    <>
      {isOwner && hasDreamTeam ? null : (
        <PromptCard
          id="dream-team-prompt-heading"
          icon={Users}
          title={m.dream_team_title()}
          text={isOwner ? m.dream_team_empty_own() : m.dream_team_prompt_visitor()}
        >
          <Link
            to="/{-$lang}/settings"
            params={{ lang }}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            {m.dream_team_setup()}
            <ArrowRight aria-hidden />
          </Link>
        </PromptCard>
      )}
      <PromptCard
        id="league-intro-heading"
        icon={Trophy}
        title={m.league_title()}
        text={m.dream_team_league_lead()}
      >
        <Link
          to="/{-$lang}/league"
          params={{ lang }}
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          {m.dream_team_league_cta()}
          <ArrowRight aria-hidden />
        </Link>
      </PromptCard>
    </>
  )
}

type PromptCardProps = {
  id: string
  icon: LucideIcon
  title: string
  text: string
  /** The call-to-action link. */
  children: ReactNode
}

function PromptCard({ id, icon: Icon, title, text, children }: PromptCardProps) {
  return (
    <section
      aria-labelledby={id}
      className="surface flex flex-col items-start justify-between gap-3 p-4"
    >
      <div className="flex flex-col gap-1">
        <h2 id={id} className="flex items-center gap-2 text-sm font-semibold">
          <Icon aria-hidden className="size-4 text-muted-foreground" />
          {title}
        </h2>
        <p className="text-sm text-pretty text-muted-foreground">{text}</p>
      </div>
      {children}
    </section>
  )
}
