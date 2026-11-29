import { Globe } from "lucide-react"

import { Linkedin } from "@/components/ui/svgs/linkedin"
import { X } from "@/components/ui/svgs/x"
import { XDark } from "@/components/ui/svgs/xDark"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import type { SocialLinks as SocialLinkUrls } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"

/** The website, X and LinkedIn icons under the player's card; nothing when there are no links. */
export function SocialLinks({ links }: { links?: SocialLinkUrls }) {
  const items = [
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
  ].filter((item) => item.url)
  if (items.length === 0) return null

  return (
    <ul className="flex items-center gap-1">
      {items.map(({ label, url, icon }) => (
        <li key={label}>
          <Tooltip>
            <TooltipTrigger
              render={
                <a
                  href={url}
                  target="_blank"
                  // Written by the player on GitHub, so search engines shouldn't count it as our endorsement.
                  rel="noreferrer nofollow ugc"
                  aria-label={m.social_link({ name: label })}
                  className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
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
