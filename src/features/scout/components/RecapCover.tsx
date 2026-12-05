import { useState } from "react"
import type { CSSProperties, ReactNode } from "react"

import { Link } from "@tanstack/react-router"
import { Download, IdCard, Play } from "lucide-react"
import { cn } from "cn"

import { trackRecapEventOnce } from "@/lib/analytics"
import { getLangParam } from "@/helpers/localized-url"

import { Button, buttonVariants } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { HeroDotField } from "@/features/scout/components/HeroDotField"
import { RecapCoverStory } from "@/features/scout/components/RecapCoverStory"
import { RecapCoverTiles } from "@/features/scout/components/RecapCoverTiles"
import { RecapShareButton } from "@/features/scout/components/RecapShareButton"
import { SeasonSnow } from "@/features/scout/components/SeasonSnow"
import { SEASON_SHARE_TIER } from "@/features/scout/constants/season-share.constants"
import { recapOgPath, recapOgVersion } from "@/features/scout/helpers/og-version"
import { playerCountry } from "@/features/scout/helpers/player-country"
import { rarityLabel } from "@/features/scout/helpers/player-text"
import type { SeasonShareInput } from "@/features/scout/helpers/season-share-text"
import { seasonStorySlides } from "@/features/scout/helpers/season-story"
import { storyScreenFileName } from "@/features/scout/helpers/story-frame"
import { POSITION_SLUGS } from "@/features/scout/schemas/leaderboard-search.schema"
import type { ListPlayer } from "@/features/scout/types/player.types"
import type { SeasonReport } from "@/features/scout/types/season.types"
import * as m from "@/paraglide/messages.js"
import { localizeHref } from "@/paraglide/runtime.js"

/** Places for the upright story pictures; one style fills all four until the others exist. */
const STORY_SLOTS = ["first", "second", "third", "fourth"] as const

/** Lighter than the recap's home page: the numbers and the picture should stay the calmest things here. */
const SNOW_FLAKES = 100

type RecapCoverProps = {
  report: SeasonReport
  /** The person's own recap reads "you"; anyone else's names them. */
  own: boolean
  onWatch: () => void
  shareInput: SeasonShareInput
}

/**
 * What a recap's address shows before its story: who it is (avatar, card, field), the year in four numbers, a
 * button that plays the story and one to the card, then the summary picture (the same one link previews use)
 * to save or share. A shared link lands here, so whoever just wants the picture gets it without sitting through
 * the story, and the story starts with sound on the tap.
 */
export function RecapCover({ report, own, onWatch, shareInput }: RecapCoverProps) {
  const lang = getLangParam()
  const { player, card, season } = report
  const image = localizeHref(`${recapOgPath(player.login)}?v=${recapOgVersion(player.fetchedAt)}`)
  const title = own
    ? m.recap_landing_title_own({ year: season.year })
    : m.recap_cover_title_other({ name: player.name, year: season.year })
  // The same lines as the story's last screen and the picture, so the three never disagree.
  const slides = seasonStorySlides(report)
  const style = { "--tier": SEASON_SHARE_TIER[card.rarity] } as CSSProperties

  return (
    <main
      id="main-content"
      tabIndex={-1}
      style={style}
      className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center gap-20 px-4 pt-10 pb-20 outline-none sm:px-6"
    >
      <SeasonSnow count={SNOW_FLAKES} />
      {/* The home hero's glow and pointer-following dots, tinted by the stat cards' rarity through `:has()`. */}
      <section className="home-hero relative isolate flex w-full flex-col items-center gap-8">
        <div aria-hidden className="home-hero-bg">
          <HeroDotField />
        </div>
        <header className="flex flex-col items-center gap-4 text-center">
          <img
            src={card.avatarUrl}
            alt=""
            width={96}
            height={96}
            className="size-20 rounded-3xl bg-muted ring-2 ring-(--tier) ring-offset-4 ring-offset-background sm:size-24"
          />
          <p className="font-mono text-xs font-medium tracking-[0.2em] text-muted-foreground">
            {m.season_story_open_eyebrow({ year: season.year })}
          </p>
          <h1 className="season-share-headline text-4xl text-balance sm:text-6xl">{title}</h1>
          <ProfileLine card={card} />
        </header>

        <RecapCoverTiles report={report} slides={slides} />

        <div className="flex flex-wrap justify-center gap-3">
          <Button size="lg" onClick={onWatch}>
            <Play aria-hidden className="fill-current" />
            {own ? m.recap_landing_watch_own() : m.recap_cover_watch()}
          </Button>
          <Link
            to="/{-$lang}/u/$username"
            params={{ lang, username: player.login }}
            className={buttonVariants({ variant: "outline", size: "lg" })}
          >
            <IdCard aria-hidden />
            {m.recap_cover_card()}
          </Link>
        </div>
      </section>

      <section
        aria-labelledby="recap-cover-download"
        className="flex w-full flex-col items-center gap-8"
      >
        <header className="flex max-w-xl flex-col items-center gap-3 text-center">
          <h2 id="recap-cover-download" className="season-share-headline text-3xl sm:text-5xl">
            {own ? m.recap_cover_download_title_own() : m.recap_cover_download_title_other()}
          </h2>
          <p className="text-pretty text-muted-foreground sm:text-lg">
            {m.recap_cover_download_lead()}
          </p>
        </header>
        {/* The four are copies of one story screen for now, holding the places of the styles to come. */}
        <RecapFormats
          story={
            <div className="grid w-full grid-cols-2 gap-4 sm:grid-cols-4">
              {STORY_SLOTS.map((slot) => (
                <RecapCoverStory key={slot} report={report} slides={slides} />
              ))}
            </div>
          }
        />
        {/* The link preview's own picture, under the formats whatever is open: the one shared most. */}
        <figure className="flex w-full max-w-3xl flex-col items-center gap-3">
          <div className="relative isolate w-full">
            {/* The card's colour glowing behind the picture, so it reads as the thing to take away. */}
            <span
              aria-hidden
              className="absolute inset-x-10 inset-y-6 -z-10 rounded-full bg-(--tier) opacity-25 blur-3xl"
            />
            <img
              src={image}
              alt={m.recap_cover_image_alt({ name: player.name, year: season.year })}
              width={1200}
              height={630}
              loading="lazy"
              className="aspect-1200/630 w-full rounded-2xl bg-muted shadow-2xl ring-1 ring-border"
            />
          </div>
          <figcaption className="font-mono text-xs text-muted-foreground">
            {m.recap_cover_image_meta()}
          </figcaption>
          <div className="flex flex-wrap justify-center gap-3">
            <a
              href={image}
              download={storyScreenFileName(player.login, season.year, "summary-wide")}
              onClick={() =>
                trackRecapEventOnce(
                  season.year,
                  { name: "recap_image_downloaded", login: player.login, image: "summary" },
                  "cover:summary"
                )
              }
              className={buttonVariants({ size: "lg" })}
            >
              <Download aria-hidden />
              {m.recap_cover_download()}
            </a>
            <RecapShareButton
              input={shareInput}
              buttonClassName={buttonVariants({ variant: "outline", size: "lg" })}
            />
          </div>
        </figure>
      </section>
    </main>
  )
}

/**
 * Whose year it is in one line from the card: rarity, rating and field. The rarity and the field open the
 * leaderboard filtered to them, within Türkiye for a player there, so the reader sees where the card stands.
 */
function ProfileLine({ card }: { card: ListPlayer }) {
  const lang = getLangParam()
  const country = playerCountry(card) === "TR" ? { country: "tr" } : {}
  const link =
    "underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:rounded-sm focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:outline-none"
  return (
    <p className="text-pretty text-muted-foreground sm:text-lg">
      <Link
        to="/{-$lang}/leaderboard"
        params={{ lang }}
        search={{ rarity: card.rarity, ...country }}
        className={link}
      >
        {rarityLabel(card.rarity)}
      </Link>
      {" · "}
      <span className="tabular-nums">{card.ovr}</span>
      {" · "}
      <Link
        to="/{-$lang}/leaderboard"
        params={{ lang }}
        search={{ pos: POSITION_SLUGS[card.position], ...country }}
        className={link}
      >
        {card.position}
      </Link>
    </p>
  )
}

type RecapFormat = "story" | "square" | "wide"

/**
 * Each format's switch: its ratio beside the name, then the line under the switch: the picture's size and the
 * places it is made for, the platforms by their own names.
 */
const FORMATS: readonly {
  value: RecapFormat
  ratio: string
  size: string
  label: () => string
  places: readonly (string | (() => string))[]
}[] = [
  {
    value: "story",
    ratio: "9:16",
    size: "1080 × 1920",
    label: m.recap_cover_format_story,
    places: ["Instagram", "WhatsApp", "TikTok"]
  },
  {
    value: "square",
    ratio: "1:1",
    size: "1080 × 1080",
    label: m.recap_cover_format_square,
    places: ["Instagram", "LinkedIn"]
  },
  {
    value: "wide",
    ratio: "4:3",
    size: "1440 × 1080",
    label: m.recap_cover_format_wide,
    places: ["X", "Facebook", m.recap_cover_format_slides]
  }
]

/** Frames a format will fill, two by two, like the stories on a phone. */
const SOON_SLOTS = ["first", "second", "third", "fourth"] as const

/** A format whose pictures aren't drawn yet: four empty frames of its shape, two by two, saying so. */
function ComingSoon({ ratio, className }: { ratio: string; className?: string }) {
  return (
    <div className={cn("grid w-full grid-cols-2 gap-4", className)}>
      {SOON_SLOTS.map((slot) => (
        <div
          key={slot}
          style={{ aspectRatio: ratio.replace(":", " / ") }}
          className="grid place-items-center rounded-2xl border border-dashed border-border text-sm text-muted-foreground"
        >
          {m.recap_cover_format_soon()}
        </div>
      ))}
    </div>
  )
}

/** The open format's size and the platforms it is for, the names set apart so they read at a glance. */
function FormatHint({ format }: { format: (typeof FORMATS)[number] }) {
  return (
    <p className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1.5 text-sm text-muted-foreground">
      <span className="font-mono text-xs tabular-nums">{format.size}</span>
      <span aria-hidden>·</span>
      {format.places.map((place) => {
        const name = typeof place === "string" ? place : place()
        return (
          <span
            key={name}
            className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-foreground"
          >
            {name}
          </span>
        )
      })}
    </p>
  )
}

/**
 * The download section's formats as tabs, with a line under the switch saying what the open format is for.
 * Only the upright stories are drawn so far; the square and 4:3 tabs hold empty frames of their shape.
 */
function RecapFormats({ story }: { story: ReactNode }) {
  const [format, setFormat] = useState<RecapFormat>("story")
  const open = FORMATS.find((item) => item.value === format)

  return (
    <Tabs
      value={format}
      onValueChange={(value: RecapFormat) => setFormat(value)}
      className="w-full items-center gap-6"
    >
      <div className="flex flex-col items-center gap-2">
        <TabsList aria-label={m.recap_cover_format_label()} className="h-10">
          {FORMATS.map((item) => (
            <TabsTrigger key={item.value} value={item.value} className="px-3">
              {item.label()}
              <span className="font-mono text-xs text-muted-foreground tabular-nums max-sm:hidden">
                {item.ratio}
              </span>
            </TabsTrigger>
          ))}
        </TabsList>
        {open ? <FormatHint format={open} /> : null}
      </div>
      <TabsContent value="story" className="flex w-full justify-center">
        {story}
      </TabsContent>
      <TabsContent value="square" className="flex w-full justify-center">
        <ComingSoon ratio="1:1" className="max-w-md" />
      </TabsContent>
      <TabsContent value="wide" className="flex w-full justify-center">
        <ComingSoon ratio="4:3" className="max-w-2xl" />
      </TabsContent>
    </Tabs>
  )
}
