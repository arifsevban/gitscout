import { Globe } from "lucide-react"

import { cn } from "@/lib/utils"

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
   * Writes each account's name beside its icon, so the links read as the player's and not the site's. On
   * screens narrower than `lg` only GitHub keeps its name; the rest fall back to icons.
   */
  showHandles?: boolean
}

/** The address a link opens, without the scheme, `www.` or a trailing slash: `github.com/ada`. */
const shortUrl = (url: string) => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")

/** The last part of a profile address: `x.com/ada` → `ada`, `linkedin.com/in/ada` → `ada`. */
const lastSegment = (url: string) => shortUrl(url).split("/").pop() ?? ""

/** The website's host alone: `ada.dev/blog` → `ada.dev`. */
const hostOf = (url: string) => shortUrl(url).split("/")[0] ?? ""

/** A player's own links, on the profile and the duel page: always GitHub, then the website, X and LinkedIn when known. */
export function SocialLinks({ login, links, showHandles = false }: SocialLinksProps) {
  const items = [
    {
      label: "GitHub",
      url: `https://github.com/${login}`,
      rel: "noreferrer",
      handle: () => `@${login}`,
      icon: <GithubLight aria-hidden className="size-4 dark:invert" />
    },
    {
      label: m.social_website(),
      url: links?.website,
      handle: hostOf,
      // Brand logos carry their own colour; the globe would otherwise sit muted next to them.
      icon: <Globe aria-hidden className="size-4 text-foreground" />
    },
    {
      label: "X",
      url: links?.x,
      handle: (url: string) => `@${lastSegment(url)}`,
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
      handle: lastSegment,
      icon: <Linkedin aria-hidden className="size-4" />
    }
  ].flatMap((item) => (item.url ? [{ ...item, url: item.url }] : []))

  return (
    <ul className="flex flex-wrap items-center gap-1">
      {items.map(({ label, url, icon, handle, rel = PLAYER_LINK_REL }) => (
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
                    showHandles && "font-mono text-xs lg:px-2",
                    showHandles && label === "GitHub" && "px-2"
                  )}
                />
              }
            >
              {icon}
              {showHandles ? (
                <span className={cn("max-w-40 truncate", label !== "GitHub" && "hidden lg:inline")}>
                  {handle(url)}
                </span>
              ) : null}
            </TooltipTrigger>
            <TooltipContent>{shortUrl(url)}</TooltipContent>
          </Tooltip>
        </li>
      ))}
    </ul>
  )
}
