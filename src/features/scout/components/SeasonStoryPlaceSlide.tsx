import type { ReactNode } from "react"

import { cn } from "cn"

import { FlagImage } from "@/features/scout/components/FlagImage"
import { LanguageIcon } from "@/features/scout/components/LanguageIcon"
import { SeasonStoryBigNumber as BigNumber } from "@/features/scout/components/SeasonStoryBigNumber"
import { SeasonStoryCount as Count } from "@/features/scout/components/SeasonStoryCount"
import { SeasonStoryEyebrow as Eyebrow } from "@/features/scout/components/SeasonStoryEyebrow"
import { SeasonStoryPart as Part } from "@/features/scout/components/SeasonStoryPart"
import { SeasonStoryScreen as Screen } from "@/features/scout/components/SeasonStoryScreen"
import { COUNTRY_FLAG_URLS } from "@/features/scout/constants/country-flag.constants"
import type { CountryCode } from "@/features/scout/constants/player-country.constants"
import { number } from "@/features/scout/helpers/player-text"
import type { SeasonStorySlide as Slide } from "@/features/scout/helpers/season-story"
import { step } from "@/features/scout/helpers/season-story-step"
import {
  fieldPlaceText,
  languageLeadText,
  languagePlaceText
} from "@/features/scout/helpers/season-story-text"
import type { SeasonReport } from "@/features/scout/types/season.types"
import * as m from "@/paraglide/messages.js"

type SeasonStoryPlaceSlideProps = {
  slide: Extract<Slide, { kind: "place" }>
  report: SeasonReport
  still: boolean
  wide: boolean
}

export function SeasonStoryPlaceSlide({ slide, report, still, wide }: SeasonStoryPlaceSlideProps) {
  const plain = (value: number) => number(value)
  const { language } = slide
  // The better place leads in the big number: the main language's when it is higher than the field's
  // (#4 among JavaScript developers over #53 among Frontend ones), the field's otherwise.
  const languageLeads = language !== null && language.rank < slide.rank
  const rank = languageLeads ? language.rank : slide.rank
  const figure = (
    <BigNumber index={1} text={`#${plain(rank)}`} enter="slam">
      <Count still={still} value={rank} format={(value) => `#${plain(value)}`} />
    </BigNumber>
  )
  const field = (
    <p style={step(2)} className="max-w-[24ch] text-xl font-semibold text-balance">
      {languageLeads ? (
        <LanguageLead language={language} />
      ) : (
        <Marked
          text={fieldPlaceText({ ...slide, position: MARK })}
          mark={<RoleBadge position={slide.position} large />}
        />
      )}
    </p>
  )
  // The other place, on the line at the foot.
  const second = languageLeads ? (
    <p style={step(3)} className="text-base text-(--ink-soft)">
      <Marked
        text={languagePlaceText({ name: MARK, rank: slide.rank, country: slide.country })}
        mark={<RoleBadge position={slide.position} />}
      />
    </p>
  ) : language ? (
    <p style={step(3)} className="flex items-center gap-2 text-base text-(--ink-soft)">
      <LanguageIcon name={language.name} className="size-5" />
      {languagePlaceText(language)}
    </p>
  ) : null
  // The flag fades in once the place has landed.
  const flag = slide.country ? (
    <span style={step(4)} data-enter="fade" className="self-start">
      {/* Eager: screens are captured while off screen, where a lazy flag may never load. */}
      <FlagImage
        src={COUNTRY_FLAG_URLS[slide.country]}
        loading="eager"
        className={cn(
          "inline-block size-auto max-w-none shrink-0 rounded-md shadow-[0_0_0_2px_rgb(255_255_255/0.85),0_10px_24px_rgb(0_0_0/0.3)]",
          wide ? "h-[min(4.5rem,18cqw)]" : "h-[min(7rem,30cqw)]"
        )}
      />
    </span>
  ) : null
  // Portrait: the place and its sentence in the words band like every screen's fact, the flag below.
  return (
    <Screen wide={wide}>
      <Part kind="lead">
        <Eyebrow index={0}>
          {report.final ? m.season_story_place_eyebrow_final() : m.season_story_place_eyebrow()}
        </Eyebrow>
        {wide ? null : figure}
        {wide ? null : field}
      </Part>
      <Part kind="visual">
        {wide ? (
          <div style={step(1)} data-enter="none" className="mt-auto flex flex-col gap-6">
            {flag}
            {figure}
          </div>
        ) : (
          flag
        )}
      </Part>
      <Part kind="tail">
        {wide ? field : null}
        {second}
      </Part>
    </Screen>
  )
}

/** Stands in for a name in a sentence, to be swapped for a logo or a badge. */
const MARK = "\u0001"

/** The field as the site's role badge, in that role's own colour; a step larger in the leading sentence. */
function RoleBadge({ position, large }: { position: string; large?: boolean }) {
  return (
    <span
      lang="en"
      data-role={position}
      className={cn(
        "season-story-role inline-flex items-center rounded-full align-middle font-semibold whitespace-nowrap",
        large ? "h-8 px-3 text-lg" : "h-6 px-2.5 text-sm"
      )}
    >
      {position}
    </span>
  )
}

/** A sentence with its marked name swapped for `mark`. */
function Marked({ text, mark }: { text: string; mark: ReactNode }) {
  const [before = "", after = ""] = text.split(MARK)
  return (
    <>
      {before}
      {mark}
      {after}
    </>
  )
}

/** The leading language place's sentence, with the language's logo beside its name. */
function LanguageLead({
  language
}: {
  language: { name: string; total: number; country: CountryCode | null }
}) {
  return (
    <Marked
      text={languageLeadText({ ...language, name: MARK })}
      mark={
        <span className="whitespace-nowrap">
          {/* Set like an emoji: centred on the letters rather than sitting on the baseline. */}
          <LanguageIcon
            name={language.name}
            loading="eager"
            className="mr-1.5 inline-block size-[0.9em] align-[-0.1em]"
          />
          {language.name}
        </span>
      }
    />
  )
}
