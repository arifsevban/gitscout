import type { ReactNode } from "react"

import { ChevronDown, Globe } from "lucide-react"

import { cn } from "@/lib/utils"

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
   * Puts the website first and names the two links that tell whose they are: the GitHub `@login` always, the
   * website's domain from `lg` up. X and LinkedIn stay icons, their address in the tooltip.
   */
  showHandles?: boolean
  /** The player's name, heading the menu that holds the links when there are more than `INLINE_LIMIT`. */
  owner?: string
}

/** With `showHandles`, up to this many links sit in the row; more fold into one menu. */
const INLINE_LIMIT = 2

/** The address a link opens, without the scheme, `www.` or a trailing slash: `github.com/ada`. */
const shortUrl = (url: string) => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")

type LinkItem = {
  label: string
  url: string | undefined
  icon: ReactNode
  rel?: string
  /** The name written beside the icon; `className` hides it on narrow screens. */
  name?: { text: (url: string) => string; className: string }
}

/** The website's host alone: `ada.dev/blog` → `ada.dev`. */
const hostOf = (url: string) => shortUrl(url).split("/")[0] ?? ""

/** A player's own links, on the profile and the duel page: always GitHub, then the website, X and LinkedIn when known. */
export function SocialLinks({ login, links, showHandles = false, owner }: SocialLinksProps) {
  const github: LinkItem = {
    label: "GitHub",
    url: `https://github.com/${login}`,
    rel: "noreferrer",
    name: { text: () => `@${login}`, className: "" },
    icon: <GithubLight aria-hidden className="size-4 dark:invert" />
  }
  const website: LinkItem = {
    label: m.social_website(),
    url: links?.website,
    name: { text: hostOf, className: "hidden lg:inline" },
    // Brand logos carry their own colour; the globe would otherwise sit muted next to them.
    icon: <Globe aria-hidden className="size-4 text-foreground" />
  }
  const items = (
    [
      ...(showHandles ? [website, github] : [github, website]),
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
    ] satisfies LinkItem[]
  ).flatMap((item: LinkItem): ResolvedLinkItem[] => (item.url ? [{ ...item, url: item.url }] : []))

  if (showHandles && items.length > INLINE_LIMIT) {
    return <SocialLinksMenu items={items} owner={owner ?? login} />
  }

  return (
    <ul className="flex flex-wrap items-center gap-1">
      {items.map(({ label, url, icon, name, rel = PLAYER_LINK_REL }) => (
        <li key={label}>
          <Tooltip>
            <TooltipTrigger
              render={
                <a
                  href={url}
                  target="_blank"
                  rel={rel}
                  aria-label={m.social_link({ name: `${label}, ${shortUrl(url)}` })}
                  className={cn(
                    "inline-flex h-8 min-w-8 items-center justify-center gap-1.5 rounded-md text-muted-foreground transition-colors outline-none hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring",
                    showHandles && name && "font-mono text-xs",
                    showHandles && name && (name.className ? "lg:px-2" : "px-2")
                  )}
                />
              }
            >
              {icon}
              {showHandles && name ? (
                <span className={cn("max-w-40 truncate", name.className)}>{name.text(url)}</span>
              ) : null}
            </TooltipTrigger>
            <TooltipContent>{shortUrl(url)}</TooltipContent>
          </Tooltip>
        </li>
      ))}
    </ul>
  )
}

type ResolvedLinkItem = LinkItem & { url: string }

/** Many links in one "Links" button: the icons preview what's inside, the menu lists each address. */
function SocialLinksMenu({ items, owner }: { items: ResolvedLinkItem[]; owner: string }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={m.profile_links_open({ name: owner, count: items.length })}
        className="inline-flex h-8 items-center gap-2 rounded-md px-2 text-xs text-muted-foreground transition-colors outline-none hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring data-popup-open:bg-accent data-popup-open:text-foreground"
      >
        <span aria-hidden className="flex items-center gap-1.5">
          {items.map(({ label, icon }) => (
            <span key={label} className="inline-flex size-4 items-center justify-center">
              {icon}
            </span>
          ))}
        </span>
        <span>{m.profile_links()}</span>
        <ChevronDown aria-hidden className="size-3.5" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto min-w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{m.profile_links_heading({ name: owner })}</DropdownMenuLabel>
          {items.map(({ label, url, icon, rel = PLAYER_LINK_REL }) => (
            <DropdownMenuItem
              key={label}
              render={<a href={url} target="_blank" rel={rel} />}
              aria-label={m.social_link({ name: `${label}, ${shortUrl(url)}` })}
            >
              <span className="inline-flex size-4 items-center justify-center">{icon}</span>
              <span className="flex min-w-0 flex-col">
                <span>{label}</span>
                <span className="max-w-56 truncate font-mono text-xs text-muted-foreground">
                  {shortUrl(url)}
                </span>
              </span>
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
