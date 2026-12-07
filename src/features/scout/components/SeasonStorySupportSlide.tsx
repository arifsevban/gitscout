import { useQuery } from "@tanstack/react-query"
import { Star } from "lucide-react"
import { cn } from "cn"

import { siteConfig } from "@/config/site.config"

import { trackEvent } from "@/lib/analytics"
import { repoStarsQueryOptions } from "@/lib/repo-stars.queries"

import { Bmc } from "@/components/ui/svgs/bmc"
import { SeasonHeadline } from "@/features/scout/components/SeasonHeadline"
import { SeasonStoryEyebrow as Eyebrow } from "@/features/scout/components/SeasonStoryEyebrow"
import { SeasonStoryPart as Part } from "@/features/scout/components/SeasonStoryPart"
import { SeasonStoryScreen as Screen } from "@/features/scout/components/SeasonStoryScreen"
import { step } from "@/features/scout/helpers/season-story-step"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

/**
 * The screen before the summary: a short ask for a star on the project's GitHub, with a coffee link under
 * it. The live story only; a saved copy shows the repo's address instead of buttons.
 */
export function SeasonStorySupportSlide({ still }: { still: boolean }) {
  const { data: stars } = useQuery(repoStarsQueryOptions())
  const count = typeof stars === "number" ? stars.toLocaleString(getLocale()) : null

  return (
    <Screen wide={false}>
      <Part kind="lead" alone className="justify-center">
        <div
          style={step(0)}
          data-enter="pop"
          className="relative mb-2 flex size-24 items-center justify-center self-start rounded-[1.75rem] bg-white/10 ring-1 ring-white/15"
        >
          <span
            aria-hidden
            className="absolute inset-0 rounded-[1.75rem] bg-github-star/25 blur-2xl"
          />
          <Star aria-hidden className="relative size-12 fill-github-star text-github-star" />
        </div>
        <Eyebrow index={1}>{m.season_story_support_eyebrow()}</Eyebrow>
        <div style={step(2)} data-enter="reveal">
          <SeasonHeadline
            as="p"
            text={m.season_story_support_title()}
            className="text-[clamp(2.25rem,12cqw,3.75rem)]"
          />
        </div>
        <p style={step(3)} className="max-w-[30ch] text-base text-pretty text-(--ink-soft)">
          {m.season_story_support_text()}
        </p>
        <div style={step(4)} data-enter="pop" className="mt-3 flex flex-col items-start gap-3">
          {still ? (
            <span className="font-mono text-sm text-(--ink-soft)">
              {siteConfig.links.github.replace(/^https:\/\//, "")}
            </span>
          ) : (
            <>
              <a
                href={siteConfig.links.github}
                target="_blank"
                rel="noreferrer"
                onClick={() => trackEvent({ name: "github_star_clicked", placement: "recap" })}
                className={cn(
                  "inline-flex h-12 items-center gap-2.5 rounded-full bg-white pr-2 pl-5 text-base font-bold text-black",
                  "outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-black"
                )}
              >
                <Star aria-hidden className="size-4.5 fill-github-star text-github-star" />
                {m.season_story_support_star()}
                <span
                  className={cn(
                    "min-w-[2ch] rounded-full bg-black/10 px-2.5 py-1 font-mono text-sm tabular-nums",
                    count === null && "invisible"
                  )}
                >
                  {count ?? "00"}
                </span>
                <span className="sr-only"> {m.new_tab()}</span>
              </a>
              <a
                href={siteConfig.links.buyMeACoffee}
                target="_blank"
                rel="noreferrer"
                onClick={() =>
                  trackEvent({ name: "outbound_clicked", target: "sponsor", placement: "recap" })
                }
                className="inline-flex h-9 items-center gap-2 rounded-full bg-[#ffdd00] px-4 text-sm font-bold text-[#0d0c22] outline-none focus-visible:ring-2 focus-visible:ring-white/70"
              >
                <Bmc aria-hidden className="h-3.5 w-auto" />
                {m.season_story_support_coffee()}
                <span className="sr-only"> {m.new_tab()}</span>
              </a>
            </>
          )}
        </div>
      </Part>
    </Screen>
  )
}
