import { cn } from "cn"

import { LanguageIcon } from "@/features/scout/components/LanguageIcon"
import { SeasonStoryEyebrow as Eyebrow } from "@/features/scout/components/SeasonStoryEyebrow"
import { SeasonStoryFacts as Facts } from "@/features/scout/components/SeasonStoryFacts"
import { SeasonStoryPart as Part } from "@/features/scout/components/SeasonStoryPart"
import { SeasonStoryScreen as Screen } from "@/features/scout/components/SeasonStoryScreen"
import {
  LANGUAGE_COLOR_FALLBACK,
  LANGUAGE_COLORS
} from "@/features/scout/constants/language-colors.constants"
import { percent } from "@/features/scout/helpers/player-text"
import type { SeasonStorySlide as Slide } from "@/features/scout/helpers/season-story"
import { step } from "@/features/scout/helpers/season-story-step"
import * as m from "@/paraglide/messages.js"

type SeasonStoryLanguagesSlideProps = {
  slide: Extract<Slide, { kind: "languages" }>
  own: boolean
  wide: boolean
}

export function SeasonStoryLanguagesSlide({ slide, own, wide }: SeasonStoryLanguagesSlideProps) {
  // A list reads best as one column; a landscape screen keeps it narrow and centred instead of split.
  return (
    <Screen
      wide={false}
      className={wide ? "mx-auto w-[min(100%,44rem)] justify-center" : undefined}
    >
      <Part kind="lead">
        <Eyebrow index={0}>
          {own ? m.season_story_languages_eyebrow_own() : m.season_story_languages_eyebrow_other()}
        </Eyebrow>
      </Part>
      <Part kind="visual">
        {/*
        The top language large right under the heading, the others close beneath it. One or two
        languages would leave the lower half empty, so a short list sits in the middle instead.
      */}
        <div
          data-enter="none"
          className={cn(
            "flex flex-col",
            slide.languages.length <= 2 && "flex-1 justify-center pb-[12cqh]"
          )}
        >
          <ol className="mt-[4cqh] flex flex-col gap-6">
            {slide.languages.map((language, index) => {
              const share = Math.round(language.share * 100)
              const color = LANGUAGE_COLORS[language.name] ?? LANGUAGE_COLOR_FALLBACK
              const top = index === 0
              return (
                <li
                  key={language.name}
                  style={step(index + 1)}
                  // The main language tips down into place, the others slide in after it.
                  data-enter={top ? "flip" : "right"}
                  // The smaller rows keep their name close to their bar.
                  className={cn("flex flex-col", top ? "gap-3" : "gap-1.5")}
                >
                  <span
                    className={cn(
                      "season-share-headline flex min-w-0 items-center gap-3",
                      top
                        ? "text-[clamp(2.25rem,11cqw,4.5rem)]"
                        : "text-[clamp(1.5rem,7cqw,2.5rem)]"
                    )}
                  >
                    <LanguageIcon name={language.name} loading="eager" className="size-[0.75em]" />
                    <span className="truncate">{language.name}</span>
                  </span>
                  <div className="flex items-center gap-3">
                    <span
                      className={cn(
                        "flex-1 overflow-hidden rounded-full bg-(--track)",
                        top ? "h-7" : "h-5"
                      )}
                    >
                      <span
                        style={{
                          ...step(index * 4),
                          width: `${share}%`,
                          backgroundColor: color
                        }}
                        className="season-story-fill-x block h-full rounded-full"
                      />
                    </span>
                    <span
                      className={cn(
                        "season-share-headline shrink-0 tabular-nums",
                        top
                          ? "text-[clamp(1.75rem,8cqw,2.75rem)]"
                          : "text-[clamp(1.25rem,6cqw,2rem)]"
                      )}
                    >
                      {percent(share)}
                    </span>
                  </div>
                </li>
              )
            })}
          </ol>
          <Facts index={slide.languages.length + 1}>
            <li className="mt-6">{m.season_story_languages_caption()}</li>
          </Facts>
        </div>
      </Part>
    </Screen>
  )
}
