import { Link } from "@tanstack/react-router"
import { ArrowUpRight } from "lucide-react"
import { cn } from "cn"

import { avatarSrc } from "@/helpers/avatar-src"
import { getLangParam } from "@/helpers/localized-url"

import { FlagImage } from "@/features/scout/components/FlagImage"
import { LanguageIcon } from "@/features/scout/components/LanguageIcon"
import { RarityChip } from "@/features/scout/components/RarityChip"
import { SeasonHeadline } from "@/features/scout/components/SeasonHeadline"
import { SeasonStoryEyebrow as Eyebrow } from "@/features/scout/components/SeasonStoryEyebrow"
import { SeasonStoryPart as Part } from "@/features/scout/components/SeasonStoryPart"
import { SeasonStoryScreen as Screen } from "@/features/scout/components/SeasonStoryScreen"
import { COUNTRY_FLAG_URLS } from "@/features/scout/constants/country-flag.constants"
import { countryName, playerCountry } from "@/features/scout/helpers/player-country"
import { statLabel } from "@/features/scout/helpers/player-text"
import type { SeasonMentor } from "@/features/scout/helpers/season-mentors"
import type { SeasonStorySlide as Slide } from "@/features/scout/helpers/season-story"
import { step } from "@/features/scout/helpers/season-story-step"
import type { StatKey } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

type SeasonStoryMentorsSlideProps = {
  slide: Extract<Slide, { kind: "mentors" }>
  own: boolean
  still: boolean
  wide: boolean
}

/** Each mentor comes in this many entrance steps after the one before (100ms a step). */
const ITEM_STEPS = 2

/**
 * Developers in the same field to follow, the closest match first, each with why they were picked: the
 * languages both write, and the strengths they share or, for a gold card, their score in its weak stat. In the live story each one
 * opens their card.
 */
export function SeasonStoryMentorsSlide({ slide, own, still, wide }: SeasonStoryMentorsSlideProps) {
  return (
    <Screen wide={false} free={wide} className={wide ? "mx-auto w-[min(100%,40rem)]" : undefined}>
      <Part kind="lead" alone>
        <Eyebrow index={0}>
          {own ? m.season_story_mentors_eyebrow_own() : m.season_story_mentors_eyebrow_other()}
        </Eyebrow>
        <div style={step(1)} data-enter="reveal">
          <SeasonHeadline
            as="p"
            text={
              slide.focus
                ? m.season_story_mentors_focus_title({ stat: statLabel(slide.focus) })
                : m.season_story_mentors_title()
            }
            className="text-[clamp(2.25rem,12cqw,3.75rem)]"
          />
        </div>
        <p style={step(2)} className="max-w-[34ch] text-base text-pretty text-(--ink-soft)">
          {/* Why these names: the card is strong, this one stat isn't; so people good at it, in the same languages. */}
          {slide.focus
            ? own
              ? m.season_story_mentors_focus_text_own({
                  stat: statLabel(slide.focus),
                  value: slide.focusValue ?? 0
                })
              : m.season_story_mentors_focus_text_other({
                  stat: statLabel(slide.focus),
                  value: slide.focusValue ?? 0
                })
            : own
              ? m.season_story_mentors_text_own()
              : m.season_story_mentors_text_other()}
        </p>
        <ul data-enter="none" className={cn("mt-1 flex flex-col gap-1.5", wide && "my-auto")}>
          {slide.mentors.map((mentor, index) => (
            <li key={mentor.player.login} style={step(3 + index * ITEM_STEPS)} data-enter="left">
              <Mentor mentor={mentor} focus={slide.focus} own={own} still={still} />
            </li>
          ))}
        </ul>
      </Part>
    </Screen>
  )
}

/**
 * One mentor on a solid panel: the photo with their rating, the name with their country's flag, the languages
 * both write, and a line on the strengths they share.
 */
function Mentor({
  mentor,
  focus,
  own,
  still
}: {
  mentor: SeasonMentor
  focus: StatKey | null
  own: boolean
  still: boolean
}) {
  const { player } = mentor
  const country = playerCountry(player)
  const strengths = new Intl.ListFormat(getLocale(), { type: "conjunction" }).format(
    mentor.sharedStrengths.map((key) => statLabel(key))
  )
  const body = (
    <>
      <span className="relative shrink-0">
        <img
          src={avatarSrc(player.avatarUrl, 96)}
          alt=""
          width={48}
          height={48}
          crossOrigin="anonymous"
          className="size-12 rounded-xl bg-white/10 object-cover"
        />
        <span className="absolute -right-1.5 -bottom-1.5">
          <RarityChip ovr={player.ovr} rarity={player.rarity} size="sm" />
        </span>
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex min-w-0 items-center gap-1.5">
          <span className="truncate text-[15px] font-bold">{player.name}</span>
          {country ? (
            <FlagImage
              src={COUNTRY_FLAG_URLS[country]}
              label={countryName(country)}
              loading="eager"
              className="h-3 w-auto shrink-0 rounded-[2px]"
            />
          ) : null}
        </span>
        <span className="flex flex-wrap gap-1">
          {mentor.shared.map((language) => (
            <span
              key={language}
              className="inline-flex items-center gap-1 rounded-full bg-white/[0.08] px-2 py-0.5 text-[11px] font-semibold text-white/80"
            >
              <LanguageIcon name={language} loading="eager" className="size-3.5 text-[8px]" />
              {language}
            </span>
          ))}
        </span>
        {focus ? (
          // What they were picked for: their score in the stat the player is working on.
          <span className="text-xs text-white/55">
            {m.season_story_mentors_focus_line({
              stat: statLabel(focus),
              value: player.stats[focus].value
            })}
          </span>
        ) : mentor.sharedStrengths.length > 0 ? (
          <span className="line-clamp-2 text-xs leading-snug text-white/55">
            {own
              ? m.season_story_mentors_strengths_own({ stats: strengths })
              : m.season_story_mentors_strengths_other({ stats: strengths })}
          </span>
        ) : null}
      </span>
    </>
  )
  const panel = "season-story-note flex items-center gap-3 rounded-2xl py-2 pr-3 pl-2.5"
  if (still) return <div className={panel}>{body}</div>
  return (
    <Link
      to="/{-$lang}/u/$username"
      params={{ lang: getLangParam(), username: player.login }}
      target="_blank"
      className={cn(
        panel,
        "group outline-none focus-visible:ring-2 focus-visible:ring-(--accent)/70"
      )}
    >
      {body}
      <ArrowUpRight
        aria-hidden
        className="size-4 shrink-0 text-white/40 transition-colors group-hover:text-white"
      />
    </Link>
  )
}
