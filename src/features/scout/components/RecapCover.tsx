import type { CSSProperties } from "react"

import { Link } from "@tanstack/react-router"
import { Download, IdCard, Play } from "lucide-react"

import { trackRecapEventOnce } from "@/lib/analytics"
import { getLangParam } from "@/helpers/localized-url"

import { Button, buttonVariants } from "@/components/ui/button"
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

/** Places for the upright story pictures; one style fills all three until the others exist. */
const STORY_SLOTS = ["first", "second", "third"] as const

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
        {/* Upright story pictures in a row, then the landscape one under them. The three are copies of one
            story screen for now, holding the places of the styles to come. */}
        <div className="grid w-full max-w-3xl grid-cols-3 gap-3 sm:gap-6">
          {STORY_SLOTS.map((slot) => (
            <RecapCoverStory key={slot} report={report} slides={slides} />
          ))}
        </div>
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
