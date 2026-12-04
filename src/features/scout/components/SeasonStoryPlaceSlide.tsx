import { FlagImage } from "@/features/scout/components/FlagImage"
import { LanguageIcon } from "@/features/scout/components/LanguageIcon"
import { SeasonStoryBigNumber as BigNumber } from "@/features/scout/components/SeasonStoryBigNumber"
import { SeasonStoryCount as Count } from "@/features/scout/components/SeasonStoryCount"
import { SeasonStoryEyebrow as Eyebrow } from "@/features/scout/components/SeasonStoryEyebrow"
import { SeasonStoryPart as Part } from "@/features/scout/components/SeasonStoryPart"
import { SeasonStoryScreen as Screen } from "@/features/scout/components/SeasonStoryScreen"
import { COUNTRY_FLAG_URLS } from "@/features/scout/constants/country-flag.constants"
import { number } from "@/features/scout/helpers/player-text"
import type { SeasonStorySlide as Slide } from "@/features/scout/helpers/season-story"
import { step } from "@/features/scout/helpers/season-story-step"
import { fieldPlaceText } from "@/features/scout/helpers/season-story-text"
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
  return (
    <Screen wide={wide}>
      <Part kind="lead">
        <Eyebrow index={0}>
          {report.final ? m.season_story_place_eyebrow_final() : m.season_story_place_eyebrow()}
        </Eyebrow>
      </Part>
      <Part kind="visual">
        <div style={step(1)} className="my-auto flex flex-col gap-6">
          {slide.country ? (
            // Eager: screens are captured while off screen, where a lazy flag may never load.
            <FlagImage
              src={COUNTRY_FLAG_URLS[slide.country]}
              loading="eager"
              className="inline-block size-auto h-[min(4.5rem,18cqw)] max-w-none shrink-0 self-start rounded-md"
            />
          ) : null}
          <BigNumber index={1} text={`#${plain(slide.rank)}`}>
            <Count still={still} value={slide.rank} format={(value) => `#${plain(value)}`} />
          </BigNumber>
        </div>
      </Part>
      <Part kind="tail">
        <p style={step(2)} className="max-w-[20ch] text-2xl font-bold text-balance">
          {fieldPlaceText(slide)}
        </p>
        {slide.language ? (
          <p
            style={step(3)}
            className="flex items-center gap-2 text-lg font-semibold text-(--ink-soft)"
          >
            <LanguageIcon name={slide.language.name} className="size-5" />
            {m.season_story_place_language({
              rank: number(slide.language.rank),
              language: slide.language.name
            })}
          </p>
        ) : null}
      </Part>
    </Screen>
  )
}
