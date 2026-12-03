import { useEffect, useState } from "react"

import { Link } from "@tanstack/react-router"
import {
  ArrowRight,
  BadgeCheck,
  Cake,
  Flag,
  Lock,
  ShieldCheck,
  ShieldHalf,
  Sparkles,
  Trophy,
  Users
} from "lucide-react"
import { cn } from "cn"

import { ACCOUNT_ELIGIBILITY } from "@/constants/account.constants"
import { TEAMS } from "@/constants/team.constants"
import type { SignInPlacement } from "@/schemas/analytics.schema"

import { avatarSrc } from "@/helpers/avatar-src"
import { getLangParam } from "@/helpers/localized-url"

import { useStartGithubLogin, useViewer } from "@/hooks/use-viewer"

import { GithubMark } from "@/components/shared/GithubMark"
import { Button, buttonVariants } from "@/components/ui/button"
import { PlayerCard } from "@/features/scout/components/PlayerCard"
import { CARD_OCCASIONS } from "@/features/scout/constants/card-occasion.constants"
import { errorText } from "@/features/scout/helpers/error-text"
import { number } from "@/features/scout/helpers/player-text"
import { useSpecialCardsSample } from "@/features/scout/hooks/use-special-cards-sample"
import { useVerifiedProof } from "@/features/scout/hooks/use-verified-proof"
import type { CardOccasion } from "@/features/scout/types/card-preview.types"
import type { ListPlayer } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"
import type { Locale } from "@/paraglide/runtime.js"

/**
 * The signed-in card first plain, then dressed as each special card in turn. One club only, one that doesn't
 * read as the site taking sides. The last holiday follows the page language: Republic Day means little to an
 * English reader, Halloween is the closer one there.
 */
function cardCycle(locale: Locale): (CardOccasion | undefined)[] {
  return [
    undefined,
    "birthday",
    "barcelona",
    "new-year",
    "programmers-day",
    locale === "tr" ? "republic-day" : "halloween"
  ]
}
const CYCLE_MS = 2600

function useCardCycle() {
  const cycle = cardCycle(getLocale())
  const [index, setIndex] = useState(0)
  useEffect(() => {
    // People who asked for less motion get the verified card standing still.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const timer = window.setInterval(
      () => setIndex((current) => (current + 1) % cycle.length),
      CYCLE_MS
    )
    return () => window.clearInterval(timer)
  }, [cycle.length])
  return cycle[index]
}

function CardLabel({ children, on = false }: { children: React.ReactNode; on?: boolean }) {
  return (
    <span
      className={cn(
        "flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-xs font-medium",
        on ? "bg-success/15 text-success" : "bg-muted text-muted-foreground"
      )}
    >
      {children}
    </span>
  )
}

/**
 * The same card before and after signing in: no check or flag on the left; on the right both, then the
 * special cards it unlocks one after another. Uses the sample card, so nothing personal is cached.
 */
function BeforeAfterCards({ player }: { player: ListPlayer }) {
  const occasion = useCardCycle()
  const before: ListPlayer = {
    ...player,
    verified: false,
    country: undefined,
    claimedCountry: undefined
  }
  const after: ListPlayer = {
    ...player,
    verified: true,
    claimedCountry: player.claimedCountry ?? player.country ?? "TR"
  }
  // A club's name would point at one team; the label speaks for every team card.
  const isTeam = TEAMS.some((team) => team === occasion)
  const special = occasion ? CARD_OCCASIONS[occasion] : undefined
  const LabelIcon = isTeam ? ShieldHalf : (special?.icon ?? BadgeCheck)
  const label = isTeam ? m.login_card_team() : special ? special.card() : m.login_card_after()

  return (
    <div aria-hidden className="flex items-center justify-center gap-3 sm:gap-6">
      <div className="flex flex-col items-center gap-4">
        <div className="[zoom:0.42] opacity-80 sm:[zoom:0.58]">
          <PlayerCard player={before} />
        </div>
        <CardLabel>{m.login_card_before()}</CardLabel>
      </div>

      <ArrowRight className="size-5 shrink-0 text-muted-foreground sm:size-6" />

      <div className="flex flex-col items-center gap-4">
        <div data-rarity={after.rarity} className="relative [zoom:0.52] sm:[zoom:0.72]">
          <div className="scout-card-glow pointer-events-none absolute -inset-10" />
          <div key={occasion ?? "plain"} className="card-swap relative">
            <PlayerCard player={after} occasion={occasion} />
          </div>
        </div>
        <CardLabel on>
          <LabelIcon className="size-3.5" />
          {label}
        </CardLabel>
      </div>
    </div>
  )
}

/** Right under the button: others already did it, and the list of them is one click away. */
function VerifiedProof() {
  const { data } = useVerifiedProof()
  const lang = getLangParam()
  if (data.count === 0) return null

  return (
    <Link
      to="/{-$lang}/leaderboard"
      params={{ lang }}
      search={{ verified: 1 }}
      className="group flex w-fit items-center gap-3 text-sm text-muted-foreground transition-colors hover:text-foreground"
    >
      <span className="flex -space-x-2">
        {data.avatars.map(({ login, avatarUrl }) => (
          <img
            key={login}
            src={avatarSrc(avatarUrl, 24)}
            alt=""
            width={24}
            height={24}
            className="size-6 rounded-full bg-muted ring-2 ring-background"
          />
        ))}
      </span>
      <span>
        {m.login_proof({ count: number(data.count) })}{" "}
        <span className="underline-offset-4 group-hover:underline">· {m.login_proof_link()}</span>
      </span>
    </Link>
  )
}

type SignInPanelProps = {
  placement: Extract<SignInPlacement, "login" | "settings">
  title: string
  /** Sayfanın ana başlığıysa `h1`; sayfanın kendi başlığı varsa `h2`. */
  headingLevel?: "h1" | "h2"
  lead: string
  /** Geri dönüşte giriş tamamlanamadıysa. */
  failed?: boolean
}

/**
 * Giriş yapmamış kişiye girişin ne kazandırdığını gösteren alan: giriş sayfası ve oturumsuz ayarlar sayfası
 * kullanır. The route must prefetch the sample card and the verified count.
 */
export function SignInPanel({
  placement,
  title,
  headingLevel = "h2",
  lead,
  failed = false
}: SignInPanelProps) {
  const Heading = headingLevel
  const lang = getLangParam()
  const { data: viewer } = useViewer()
  const { data: sample } = useSpecialCardsSample()
  const start = useStartGithubLogin(placement)
  const showError = failed || start.isError

  // Read row by row: what changes on the card, then the special cards, then what is done with others.
  const benefits = [
    {
      id: "verified",
      icon: BadgeCheck,
      tint: "bg-verified/12 text-verified",
      title: m.login_benefit_verified_title(),
      text: m.login_benefit_verified()
    },
    {
      id: "country",
      icon: Flag,
      tint: "bg-destructive/12 text-destructive",
      title: m.login_benefit_country_title(),
      text: m.login_benefit_country()
    },
    {
      id: "special",
      icon: Sparkles,
      tint: "bg-github-star/15 text-github-star",
      title: m.login_benefit_special_title(),
      text: m.login_benefit_special()
    },
    {
      id: "birthday",
      icon: Cake,
      tint: "bg-chart-away/15 text-chart-away",
      title: m.login_benefit_birthday_title(),
      text: m.login_benefit_birthday()
    },
    {
      id: "dream-team",
      icon: Users,
      tint: "bg-success/12 text-success",
      title: m.login_benefit_dream_team_title(),
      text: m.login_benefit_dream_team()
    },
    {
      id: "league",
      icon: Trophy,
      tint: "bg-chart-home/15 text-chart-home",
      title: m.league_title(),
      text: m.login_benefit_league()
    }
  ]

  return (
    <div className="grid items-center gap-x-12 gap-y-3 lg:grid-cols-[minmax(0,24rem)_1fr]">
      {/* The heading spans both columns so it stays on one line above the text and the cards. */}
      <Heading className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl lg:col-span-2">
        {title}
      </Heading>

      <div className="flex flex-col gap-8 self-start">
        <div className="flex flex-col gap-4">
          <p className="font-mono text-pretty text-muted-foreground">{lead}</p>

          {showError ? (
            <p role="alert" className="text-sm text-destructive">
              {errorText(start.error, m.login_failed)}
            </p>
          ) : null}

          {viewer ? (
            <Link
              to="/{-$lang}/u/$username"
              params={{ lang, username: viewer.login }}
              className={buttonVariants({ size: "lg", className: "w-full sm:w-fit" })}
            >
              {m.login_go_to_profile()}
            </Link>
          ) : (
            <Button
              size="lg"
              className="w-full sm:w-fit"
              disabled={start.isPending || start.isSuccess}
              onClick={() => start.mutate()}
            >
              <GithubMark />
              {m.login_continue_github()}
            </Button>
          )}

          <VerifiedProof />
        </div>

        <ul className="grid grid-cols-2 gap-x-6 gap-y-4">
          {benefits.map(({ id, icon: Icon, tint, title: benefitTitle, text }) => (
            <li key={id} className="flex items-center gap-3 text-sm">
              <span
                className={cn("flex size-8 shrink-0 items-center justify-center rounded-md", tint)}
              >
                <Icon aria-hidden className="size-4" />
              </span>
              <span className="flex flex-col">
                <span className="font-medium">{benefitTitle}</span>
                <span className="text-xs text-pretty text-muted-foreground">{text}</span>
              </span>
            </li>
          ))}
        </ul>

        {/* Both notes share one layout: icon, then text, balanced so no line ends with a lone word. */}
        <ul className="flex flex-col gap-2.5 border-t pt-5 text-xs text-muted-foreground">
          <li className="flex items-start gap-2.5">
            <ShieldCheck aria-hidden className="mt-px size-3.5 shrink-0" />
            <span className="text-balance">
              {m.login_eligibility({
                months: ACCOUNT_ELIGIBILITY.minAgeMonths
              })}
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <Lock aria-hidden className="mt-px size-3.5 shrink-0" />
            <span className="text-balance">{m.login_privacy()}</span>
          </li>
        </ul>
      </div>

      {sample ? <BeforeAfterCards player={sample} /> : null}
    </div>
  )
}
