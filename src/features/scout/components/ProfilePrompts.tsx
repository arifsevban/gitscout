import type { ReactNode } from "react"

import { Link } from "@tanstack/react-router"
import { ArrowRight, Building2, Cake, Coffee, Mail, Swords, Trophy, Users } from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { cn } from "cn"

import { siteConfig } from "@/config/site.config"

import { trackEvent } from "@/lib/analytics"
import { getLangParam } from "@/helpers/localized-url"

import { useViewer } from "@/hooks/use-viewer"

import { buttonVariants } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { ProfileCta } from "@/features/scout/components/ProfileCta"
import { sameLogin } from "@/features/scout/helpers/same-login"
import { useEmailPrefs } from "@/features/scout/hooks/use-email-prefs"
import { usePlayerCompanyLeague } from "@/features/scout/hooks/use-league"
import type { PlayerDetail } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"

type ProfilePromptsProps = {
  player: Pick<PlayerDetail, "login" | "name" | "rarity" | "ranking" | "dreamTeam">
}

// Quiet links in the corner, so the cards read as suggestions rather than a stack of competing buttons.
const ACTION_CLASS = buttonVariants({ variant: "ghost", size: "sm", className: "-me-2 self-end" })

/**
 * The side column at the foot of a profile. The owner gets small cards for what to do next with their
 * account; a visitor gets the box for their own card, a duel with this one and a way to support the project.
 */
export function ProfilePrompts({ player }: ProfilePromptsProps) {
  // Who is viewing is only known in the browser; the server-rendered page is the visitor's.
  const { data: viewer } = useViewer()
  const lang = getLangParam()

  if (viewer && sameLogin(viewer.login, player.login)) {
    return (
      // On wide screens the cards share the badge's height, so both columns end on the same line.
      <div className="flex flex-col gap-4 sm:max-lg:grid sm:max-lg:grid-cols-2 lg:*:flex-1">
        {/* With a team picked, the team itself is on the page above. */}
        {player.dreamTeam.length > 0 ? null : (
          <PromptCard icon={Users} title={m.dream_team_title()} text={m.dream_team_empty_own()}>
            <Link
              to="/{-$lang}/settings"
              params={{ lang }}
              onClick={() => trackEvent({ name: "cta_clicked", placement: "profile_dream_team" })}
              className={ACTION_CLASS}
            >
              {m.dream_team_setup()}
              <ArrowRight aria-hidden />
            </Link>
          </PromptCard>
        )}
        <LeagueCard login={player.login} />
        <PromptCard icon={Swords} title={m.nav_duel()} text={m.prompt_duel_owner_lead()}>
          <Link
            to="/{-$lang}/vs"
            params={{ lang }}
            search={{ left: player.login }}
            onClick={() => trackEvent({ name: "cta_clicked", placement: "profile_duel" })}
            className={ACTION_CLASS}
          >
            {m.home_duel_find_rival()}
            <ArrowRight aria-hidden />
          </Link>
        </PromptCard>
        <NextStepCard hasBirthDate={viewer.birthDate !== null} />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4 sm:max-lg:grid sm:max-lg:grid-cols-2">
      {/* Grows to take up whatever height the badge leaves, so both columns end on the same line. */}
      <div className="flex flex-col sm:max-lg:col-span-2 lg:flex-1">
        <ProfileCta player={player} viewerLogin={viewer?.login ?? null} />
      </div>
      <PromptCard icon={Swords} title={m.nav_duel()} text={m.prompt_duel_visitor_lead()}>
        {/* Signed in, the duel opens straight away against the viewer's own card. */}
        {viewer ? (
          <Link
            to="/{-$lang}/vs/$left/$right"
            params={{ lang, left: viewer.login, right: player.login }}
            onClick={() => trackEvent({ name: "cta_clicked", placement: "profile_duel" })}
            className={ACTION_CLASS}
          >
            {m.similar_duel({ name: player.name })}
            <ArrowRight aria-hidden />
          </Link>
        ) : (
          <Link
            to="/{-$lang}/vs"
            params={{ lang }}
            search={{ left: player.login }}
            onClick={() => trackEvent({ name: "cta_clicked", placement: "profile_duel" })}
            className={ACTION_CLASS}
          >
            {m.similar_duel({ name: player.name })}
            <ArrowRight aria-hidden />
          </Link>
        )}
      </PromptCard>
      <SupportCard />
    </div>
  )
}

/**
 * The owner's league card: their company's league when their GitHub profile names one, with their place in it,
 * otherwise the friend league. The company is looked up after the page, so the friend card shows meanwhile.
 */
function LeagueCard({ login }: { login: string }) {
  const { data: company } = usePlayerCompanyLeague(login)
  const lang = getLangParam()
  if (company) {
    return (
      <PromptCard
        icon={Building2}
        title={m.company_prompt_title({ name: company.name })}
        text={m.company_prompt_text({
          name: company.name,
          count: company.members,
          rank: company.rank
        })}
      >
        <Link
          to="/{-$lang}/league/c/$slug"
          params={{ lang, slug: company.slug }}
          onClick={() => trackEvent({ name: "cta_clicked", placement: "profile_company_league" })}
          className={ACTION_CLASS}
        >
          {m.company_prompt_cta()}
          <ArrowRight aria-hidden />
        </Link>
      </PromptCard>
    )
  }
  return (
    <PromptCard icon={Trophy} title={m.league_title()} text={m.dream_team_league_lead()}>
      <Link
        to="/{-$lang}/league"
        params={{ lang }}
        onClick={() => trackEvent({ name: "cta_clicked", placement: "profile_league" })}
        className={ACTION_CLASS}
      >
        {m.dream_team_league_cta()}
        <ArrowRight aria-hidden />
      </Link>
    </PromptCard>
  )
}

/** The owner's one open step: their birth date, then the weekly email, and once both are done a support ask. */
function NextStepCard({ hasBirthDate }: { hasBirthDate: boolean }) {
  // The email choice only decides the card once the birth date is in, so it isn't fetched before.
  const { prefs, loaded } = useEmailPrefs(hasBirthDate)
  const lang = getLangParam()

  if (!hasBirthDate) {
    return (
      <PromptCard icon={Cake} title={m.birthday_card()} text={m.prompt_birthday_lead()}>
        <Link
          to="/{-$lang}/settings"
          params={{ lang }}
          onClick={() => trackEvent({ name: "cta_clicked", placement: "profile_birthday" })}
          className={ACTION_CLASS}
        >
          {m.prompt_birthday_cta()}
          <ArrowRight aria-hidden />
        </Link>
      </PromptCard>
    )
  }
  if (!loaded) return <Skeleton className="h-36 rounded-xl" />
  if (!prefs.weekly) {
    return (
      <PromptCard icon={Mail} title={m.settings_email_title()} text={m.prompt_email_lead()}>
        <Link
          to="/{-$lang}/settings"
          params={{ lang }}
          hash="email-prefs"
          onClick={() => trackEvent({ name: "cta_clicked", placement: "profile_email" })}
          className={ACTION_CLASS}
        >
          {m.prompt_email_cta()}
          <ArrowRight aria-hidden />
        </Link>
      </PromptCard>
    )
  }
  return <SupportCard />
}

/** Tinted in Buy Me a Coffee's yellow wherever it appears, so the one ask on the page is easy to spot. */
function SupportCard() {
  return (
    <PromptCard
      icon={Coffee}
      title={m.home_support_title()}
      text={m.prompt_support_lead()}
      className="border-[#ffdd00]/50 bg-[color-mix(in_oklab,#ffdd00_7%,var(--card))] [&_h2_svg]:text-[#e6c700]"
    >
      <a
        href={siteConfig.links.buyMeACoffee}
        target="_blank"
        rel="noreferrer"
        onClick={() =>
          trackEvent({ name: "outbound_clicked", target: "sponsor", placement: "profile" })
        }
        className={ACTION_CLASS}
      >
        {m.footer_support()}
        <ArrowRight aria-hidden />
        <span className="sr-only"> {m.new_tab()}</span>
      </a>
    </PromptCard>
  )
}

type PromptCardProps = {
  icon: LucideIcon
  title: string
  text: string
  className?: string
  /** The call-to-action link, drawn in the bottom-right corner. */
  children: ReactNode
}

function PromptCard({ icon: Icon, title, text, className, children }: PromptCardProps) {
  return (
    <section className={cn("surface flex flex-col justify-between gap-2 p-5", className)}>
      <div className="flex flex-col gap-1">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <Icon aria-hidden className="size-4 text-muted-foreground" />
          {title}
        </h2>
        <p className="text-sm text-pretty text-muted-foreground">{text}</p>
      </div>
      {children}
    </section>
  )
}
