import type { ReactNode } from "react"

import { ChevronDown, ExternalLink, Globe, Link2 } from "lucide-react"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu"
import { GithubLight } from "@/components/ui/svgs/githubLight"
import { Linkedin } from "@/components/ui/svgs/linkedin"
import { X } from "@/components/ui/svgs/x"
import { XDark } from "@/components/ui/svgs/xDark"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import type { SocialLinks as SocialLinkUrls } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"

/** Written by the player on GitHub, so search engines shouldn't count these links as our endorsement. */
const PLAYER_LINK_REL = "noreferrer nofollow ugc"

type SocialLinksProps = {
  login: string
  links?: SocialLinkUrls
  /**
   * The player's name. When given, the links fold into one "Links" menu headed by it, website first, so they
   * read as the player's and not the site's.
   */
  owner?: string
}

/** The address a link opens, without the scheme, `www.` or a trailing slash: `github.com/ada`. */
const shortUrl = (url: string) => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")

type LinkItem = { label: string; url: string | undefined; icon: ReactNode; rel?: string }
type ResolvedLinkItem = LinkItem & { url: string }

/** A player's own links, on the profile and the duel page: always GitHub, then the website, X and LinkedIn when known. */
export function SocialLinks({ login, links, owner }: SocialLinksProps) {
  const github: LinkItem = {
    label: "GitHub",
    url: `https://github.com/${login}`,
    rel: "noreferrer",
    icon: <GithubLight aria-hidden className="size-4 dark:invert" />
  }
  const website: LinkItem = {
    label: m.social_website(),
    url: links?.website,
    // Brand logos carry their own colour; the globe would otherwise sit muted next to them.
    icon: <Globe aria-hidden className="size-4 text-foreground" />
  }
  const items = [
    ...(owner ? [website, github] : [github, website]),
    {
      label: "X",
      url: links?.x,
      icon: (
        <>
          <X aria-hidden className="size-3.5 dark:hidden" />
          <XDark aria-hidden className="hidden size-3.5 dark:block" />
        </>
      )
    },
    {
      label: "LinkedIn",
      url: links?.linkedin,
      icon: <Linkedin aria-hidden className="size-4" />
    }
  ].flatMap((item: LinkItem): ResolvedLinkItem[] => (item.url ? [{ ...item, url: item.url }] : []))

  if (owner) return <SocialLinksMenu items={items} owner={owner} />

  return (
    <ul className="flex items-center gap-1">
      {items.map(({ label, url, icon, rel = PLAYER_LINK_REL }) => (
        <li key={label}>
          <Tooltip>
            <TooltipTrigger
              render={
                <a
                  href={url}
                  target="_blank"
                  rel={rel}
                  aria-label={m.social_link({ name: label })}
                  className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring"
                />
              }
            >
              {icon}
            </TooltipTrigger>
            <TooltipContent>{label}</TooltipContent>
          </Tooltip>
        </li>
      ))}
    </ul>
  )
}

/** The links in one "Links" button; the menu lists each address beside its icon, opening in a new tab. */
function SocialLinksMenu({ items, owner }: { items: ResolvedLinkItem[]; owner: string }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={m.profile_links_open({ name: owner, count: items.length })}
        className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md px-2 text-xs text-muted-foreground transition-colors outline-none hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring data-popup-open:bg-accent data-popup-open:text-foreground"
      >
        <Link2 aria-hidden className="size-4" />
        <span>{m.profile_links()}</span>
        <ChevronDown aria-hidden className="size-3.5" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto min-w-60">
        <DropdownMenuGroup className="flex flex-col gap-0.5">
          <DropdownMenuLabel>{m.profile_links_heading({ name: owner })}</DropdownMenuLabel>
          {items.map(({ label, url, icon, rel = PLAYER_LINK_REL }) => (
            <DropdownMenuItem
              key={label}
              render={<a href={url} target="_blank" rel={rel} />}
              aria-label={m.social_link({ name: `${label}, ${shortUrl(url)}` })}
              className="cursor-pointer gap-3 py-2"
            >
              <span className="inline-flex size-4 items-center justify-center">{icon}</span>
              {/* The icon and address already say which account it is; the label stays in the accessible name. */}
              <span className="max-w-56 min-w-0 flex-1 truncate font-mono text-xs">
                {shortUrl(url)}
              </span>
              {/* Shown on the highlighted row only (hover or keyboard), so the list stays calm. */}
              <ExternalLink
                aria-hidden
                className="size-3.5 text-muted-foreground opacity-0 transition-opacity group-data-highlighted/dropdown-menu-item:opacity-100"
              />
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
