import { Link } from "@tanstack/react-router"
import { Swords } from "lucide-react"
import { cn } from "cn"

import { avatarSrc } from "@/helpers/avatar-src"
import { getLangParam } from "@/helpers/localized-url"

import { RarityChip } from "@/features/scout/components/RarityChip"
import { SeasonHeadline } from "@/features/scout/components/SeasonHeadline"
import { SeasonStoryEyebrow as Eyebrow } from "@/features/scout/components/SeasonStoryEyebrow"
import { SeasonStoryPart as Part } from "@/features/scout/components/SeasonStoryPart"
import { SeasonStoryScreen as Screen } from "@/features/scout/components/SeasonStoryScreen"
import type { SeasonStorySlide as Slide } from "@/features/scout/helpers/season-story"
import { step } from "@/features/scout/helpers/season-story-step"
import type { SeasonReport } from "@/features/scout/types/season.types"
import * as m from "@/paraglide/messages.js"

type SeasonStoryRivalSlideProps = {
  slide: Extract<Slide, { kind: "rival" }>
  report: SeasonReport
  own: boolean
  still: boolean
  wide: boolean
}

export function SeasonStoryRivalSlide({
  slide,
  report,
  own,
  still,
  wide
}: SeasonStoryRivalSlideProps) {
  const { card } = report
  const lang = getLangParam()
  const { rival } = slide
  return (
    <Screen wide={wide}>
      <Part kind="lead">
        <Eyebrow index={0}>{m.season_story_rival_eyebrow()}</Eyebrow>
        <div style={step(1)} data-enter="reveal">
          <SeasonHeadline
            as="p"
            text={
              slide.local
                ? own
                  ? m.season_story_rival_title_local_own()
                  : m.season_story_rival_title_local_other()
                : own
                  ? m.season_story_rival_title_own()
                  : m.season_story_rival_title_other()
            }
            className="text-[clamp(2.5rem,13cqw,4.5rem)]"
          />
        </div>
      </Part>
      <Part kind="visual">
        <div
          style={step(2)}
          data-enter="none"
          className={cn("grid grid-cols-[1fr_auto_1fr] items-start gap-3", !wide && "my-auto")}
        >
          {/* The two sides come in from either edge and meet in the middle. */}
          <Face
            name={card.name}
            avatar={card.avatarUrl}
            ovr={card.ovr}
            rarity={card.rarity}
            enter="left"
          />
          <span style={step(4)} data-enter="slam" className="mt-[min(3.5rem,13cqw)]">
            <Swords aria-hidden className="size-7 text-(--ink-soft)" />
          </span>
          <Face
            name={rival.name}
            avatar={rival.avatarUrl}
            ovr={rival.ovr}
            rarity={rival.rarity}
            enter="right"
          />
        </div>
        {/* Under the two faces, the way into the duel between them. */}
        {still ? null : (
          <Link
            style={step(3)}
            to="/{-$lang}/vs/$left/$right"
            params={{ lang, left: card.login, right: rival.login }}
            className={cn(
              "season-story-action inline-flex h-12 w-fit items-center gap-2 self-center rounded-full bg-white px-6 font-bold text-black outline-none focus-visible:ring-4 focus-visible:ring-(--accent)/60",
              wide && "mt-6"
            )}
          >
            <Swords aria-hidden className="size-4" />
            {m.season_rival_duel()}
          </Link>
        )}
      </Part>
    </Screen>
  )
}

function Face({
  name,
  avatar,
  ovr,
  rarity,
  enter
}: {
  name: string
  avatar: string
  ovr: number
  rarity: SeasonReport["card"]["rarity"]
  enter: "left" | "right"
}) {
  return (
    <div
      style={step(enter === "left" ? 2 : 3)}
      data-enter={enter}
      className="flex min-w-0 flex-col items-center gap-2 text-center"
    >
      <img
        src={avatarSrc(avatar, 288)}
        alt=""
        width={144}
        height={144}
        className="size-[min(8.5rem,32cqw)] rounded-full bg-white/10 ring-2 ring-(--tier)"
      />
      <span className="line-clamp-2 w-full text-lg leading-tight font-bold text-balance break-words">
        {name}
      </span>
      <RarityChip ovr={ovr} rarity={rarity} />
    </div>
  )
}
