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
  /** Writes `@login` beside the GitHub icon, so the links read as the player's and not the site's. */
  showLogin?: boolean
}

/** The address a link opens, without the scheme, `www.` or a trailing slash: `github.com/ada`. */
const shortUrl = (url: string) => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")

/** A player's own links, on the profile and the duel page: always GitHub, then the website, X and LinkedIn when known. */
export function SocialLinks({ login, links, showLogin = false }: SocialLinksProps) {
  const items = [
    {
      label: "GitHub",
      url: `https://github.com/${login}`,
      rel: "noreferrer",
      icon: <GithubLight aria-hidden className="size-4 dark:invert" />
    },
    {
      label: m.social_website(),
      url: links?.website,
      icon: <Globe aria-hidden className="size-4" />
    },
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
  ].flatMap((item) => (item.url ? [{ ...item, url: item.url }] : []))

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
                  aria-label={m.social_link({ name: `${label}, ${shortUrl(url)}` })}
                  className={cn(
                    "inline-flex h-8 min-w-8 items-center justify-center gap-1.5 rounded-md text-muted-foreground transition-colors outline-none hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring",
                    showLogin && label === "GitHub" && "px-2 font-mono text-xs"
                  )}
                />
              }
            >
              {icon}
              {showLogin && label === "GitHub" ? <span>@{login}</span> : null}
            </TooltipTrigger>
            <TooltipContent>{shortUrl(url)}</TooltipContent>
          </Tooltip>
        </li>
      ))}
    </ul>
  )
}
