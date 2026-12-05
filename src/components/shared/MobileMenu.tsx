import { useQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { Crown, Languages, LogIn, Menu, Snowflake, Sparkles, Star, Trophy } from "lucide-react"

import { siteConfig } from "@/config/site.config"

import { trackEvent } from "@/lib/analytics"
import { repoStarsQueryOptions } from "@/lib/repo-stars.queries"
import { avatarSrc } from "@/helpers/avatar-src"
import { getLangParam } from "@/helpers/localized-url"

import { useViewer } from "@/hooks/use-viewer"

import { AccountMenuItems } from "@/components/shared/AccountMenuItems"
import { GithubMark } from "@/components/shared/GithubMark"
import { SeasonNavLink } from "@/components/shared/SeasonNavLink"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu"
import * as m from "@/paraglide/messages.js"
import { getLocale, setLocale } from "@/paraglide/runtime.js"

/**
 * Secondary header items on narrow screens: the season (by name; the bar shows only its snowflake), the three card showcases, league, language, GitHub and account share one
 * menu; the main links stay visible in the header. The trigger is the avatar when signed in.
 */
export function MobileMenu() {
  const lang = getLangParam()
  const next = getLocale() === "tr" ? "en" : "tr"
  const { data: viewer } = useViewer()
  const { data: stars } = useQuery(repoStarsQueryOptions())

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={viewer ? m.account_menu({ login: viewer.login }) : m.nav_more()}
        className="inline-flex size-7 items-center justify-center overflow-hidden rounded-full text-muted-foreground ring-1 ring-border transition-colors outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring"
      >
        {viewer ? (
          <img
            src={avatarSrc(viewer.avatarUrl, 28)}
            alt=""
            width={28}
            height={28}
            className="size-full"
          />
        ) : (
          <Menu aria-hidden className="size-4" />
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto min-w-48">
        <DropdownMenuItem render={<SeasonNavLink />}>
          <Snowflake aria-hidden />
          {m.nav_season()}
        </DropdownMenuItem>
        <DropdownMenuItem render={<Link to="/{-$lang}/special-cards" params={{ lang }} />}>
          <Sparkles aria-hidden />
          {m.nav_special_cards()}
        </DropdownMenuItem>
        <DropdownMenuItem render={<Link to="/{-$lang}/hall-of-fame" params={{ lang }} />}>
          <Crown aria-hidden />
          {m.nav_hall_of_fame()}
        </DropdownMenuItem>
        <DropdownMenuItem render={<Link to="/{-$lang}/github-stars" params={{ lang }} />}>
          <Star aria-hidden />
          {m.nav_github_stars()}
        </DropdownMenuItem>
        {/* Signed-in people have it among their account items below. */}
        {viewer ? null : (
          <DropdownMenuItem render={<Link to="/{-$lang}/league" params={{ lang }} />}>
            <Trophy aria-hidden />
            {m.league_title()}
          </DropdownMenuItem>
        )}
        <DropdownMenuItem lang={next} onClick={() => void setLocale(next)}>
          <Languages aria-hidden />
          {m.language_switch()}
        </DropdownMenuItem>
        <DropdownMenuItem
          render={
            <a
              href={siteConfig.links.github}
              target="_blank"
              rel="noreferrer"
              onClick={() => trackEvent({ name: "github_star_clicked", placement: "header" })}
            />
          }
        >
          <GithubMark />
          {m.github_star_button()}
          {typeof stars === "number" ? (
            <span className="ms-auto inline-flex items-center gap-1 ps-3 font-mono text-xs text-muted-foreground tabular-nums">
              <Star aria-hidden className="size-3 fill-github-star text-github-star" />
              {stars.toLocaleString(getLocale())}
            </span>
          ) : null}
          <span className="sr-only"> {m.new_tab()}</span>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        {viewer ? (
          <AccountMenuItems login={viewer.login} />
        ) : (
          <DropdownMenuItem render={<Link to="/{-$lang}/login" params={{ lang }} />}>
            <LogIn aria-hidden />
            {m.account_login()}
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
