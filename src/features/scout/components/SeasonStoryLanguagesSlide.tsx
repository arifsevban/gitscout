import { cn } from "cn"

import { LanguageIcon } from "@/features/scout/components/LanguageIcon"
import { SeasonStoryEyebrow as Eyebrow } from "@/features/scout/components/SeasonStoryEyebrow"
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
  const [first, ...rest] = slide.languages
  // Portrait: the main language in its own card fills the words band, so the list below starts where
  // every screen's visual does with no gap above it. A landscape screen keeps one narrow, centred column.
  return (
    <Screen wide={false} free={wide} className={wide ? "mx-auto w-[min(100%,44rem)]" : undefined}>
      <Part kind="lead">
        <Eyebrow index={0}>
          {own ? m.season_story_languages_eyebrow_own() : m.season_story_languages_eyebrow_other()}
        </Eyebrow>
        {first ? <MainLanguage language={first} wide={wide} /> : null}
      </Part>
      <Part kind="visual" deep>
        <ol
          data-enter="none"
          className={cn("flex flex-col gap-6", wide && "mt-2 mb-auto pb-[8cqh]")}
        >
          {rest.map((language, offset) => (
            <li
              key={language.name}
              style={step(offset + 2)}
              data-enter="right"
              className="flex flex-col gap-1.5"
            >
              <LanguageRow language={language} index={offset + 1} top={false} />
            </li>
          ))}
        </ol>
      </Part>
    </Screen>
  )
}

/**
 * The main language set apart in a card tinted with its own colour (the screen's colour): the place, the
 * logo and the name on top, the share and its bar right under them, tilted a little like a card laid on
 * the screen.
 */
function MainLanguage({
  language,
  wide
}: {
  language: { name: string; share: number }
  wide: boolean
}) {
  const share = Math.round(language.share * 100)
  return (
    <div
      style={step(1)}
      data-enter="right"
      className={cn(
        "season-story-lead-card flex flex-col gap-3 rounded-3xl p-5",
        // A little further from the label on a portrait screen, so the tilted card doesn't crowd it.
        wide ? "mt-auto" : "mt-4"
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="season-share-headline flex min-w-0 items-center gap-3 text-[clamp(2.25rem,11cqw,4.5rem)]">
          <LanguageIcon name={language.name} loading="eager" className="size-[0.75em]" />
          <span className="truncate">{language.name}</span>
        </span>
        <span className="mt-1 shrink-0 rounded-full border border-current px-2.5 py-0.5 font-mono text-sm font-semibold text-(--ink-soft)">
          #1
        </span>
      </div>
      <div className="flex flex-col gap-3">
        <span className="season-share-headline text-[clamp(3rem,16cqw,6rem)] tabular-nums">
          {percent(share)}
        </span>
        <span className="h-3 overflow-hidden rounded-full bg-white/15">
          <span
            style={{ ...step(2), width: `${share}%` }}
            className="season-story-fill-x block h-full rounded-full bg-(--screen)"
          />
        </span>
      </div>
    </div>
  )
}

/** One language: its logo and name over its bar, the share at the end in one width for every row. */
function LanguageRow({
  language,
  index,
  top
}: {
  language: { name: string; share: number }
  index: number
  top: boolean
}) {
  const share = Math.round(language.share * 100)
  const color = LANGUAGE_COLORS[language.name] ?? LANGUAGE_COLOR_FALLBACK
  return (
    <>
      <span
        className={cn(
          "season-share-headline flex min-w-0 items-center gap-3",
          top ? "text-[clamp(2.25rem,11cqw,4.5rem)]" : "text-[clamp(1.5rem,7cqw,2.5rem)]"
        )}
      >
        <LanguageIcon name={language.name} loading="eager" className="size-[0.75em]" />
        <span className="truncate">{language.name}</span>
      </span>
      <div className="flex items-center gap-3">
        <span
          className={cn("flex-1 overflow-hidden rounded-full bg-(--track)", top ? "h-7" : "h-5")}
        >
          <span
            style={{ ...step(index * 2), width: `${share}%`, backgroundColor: color }}
            className="season-story-fill-x block h-full rounded-full"
          />
        </span>
        {/* One width for every share, so all the bars end in one line. */}
        <span
          className={cn(
            "season-share-headline w-[min(6rem,22cqw)] shrink-0 text-right tabular-nums",
            top ? "text-[clamp(1.75rem,8cqw,2.75rem)]" : "text-[clamp(1.25rem,6cqw,2rem)]"
          )}
        >
          {percent(share)}
        </span>
      </div>
    </>
  )
}
