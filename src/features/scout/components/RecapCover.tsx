import { Link } from "@tanstack/react-router"
import { Download, IdCard, Play } from "lucide-react"

import { trackRecapEventOnce } from "@/lib/analytics"
import { getLangParam } from "@/helpers/localized-url"

import { Button, buttonVariants } from "@/components/ui/button"
import { RecapCoverTiles } from "@/features/scout/components/RecapCoverTiles"
import { RecapShareButton } from "@/features/scout/components/RecapShareButton"
import { SeasonSnow } from "@/features/scout/components/SeasonSnow"
import { recapOgPath, recapOgVersion } from "@/features/scout/helpers/og-version"
import type { SeasonShareInput } from "@/features/scout/helpers/season-share-text"
import { seasonStorySlides } from "@/features/scout/helpers/season-story"
import { storyScreenFileName } from "@/features/scout/helpers/story-frame"
import type { SeasonReport } from "@/features/scout/types/season.types"
import * as m from "@/paraglide/messages.js"
import { localizeHref } from "@/paraglide/runtime.js"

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
 * What a recap's address shows before its story: the year in a few numbers, a button that plays the story and
 * one to the card, then the summary picture (the same one link previews use) to save or share. A shared link
 * lands here, so whoever just wants the picture gets it without sitting through the story, and the story
 * starts with sound on the tap.
 */
export function RecapCover({ report, own, onWatch, shareInput }: RecapCoverProps) {
  const lang = getLangParam()
  const { player, season } = report
  const image = localizeHref(`${recapOgPath(player.login)}?v=${recapOgVersion(player.fetchedAt)}`)
  const title = own
    ? m.recap_landing_title_own({ year: season.year })
    : m.recap_cover_title_other({ name: player.name, year: season.year })
  // The same lines as the story's last screen and the picture, so the three never disagree.
  const slides = seasonStorySlides(report)

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center gap-16 px-4 pt-10 pb-20 outline-none sm:px-6"
    >
      <SeasonSnow count={SNOW_FLAKES} />
      <section className="flex w-full flex-col items-center gap-8">
        <header className="flex flex-col items-center gap-3 text-center">
          <h1 className="season-share-headline text-4xl text-balance sm:text-5xl">{title}</h1>
          <p className="max-w-xl font-mono text-pretty text-muted-foreground">
            {m.card_recap_lead()}
          </p>
        </header>

        <RecapCoverTiles report={report} slides={slides} />

        <div className="flex flex-wrap justify-center gap-3">
          <Button onClick={onWatch}>
            <Play aria-hidden className="fill-current" />
            {own ? m.recap_landing_watch_own() : m.recap_cover_watch()}
          </Button>
          <Link
            to="/{-$lang}/u/$username"
            params={{ lang, username: player.login }}
            className={buttonVariants({ variant: "outline" })}
          >
            <IdCard aria-hidden />
            {m.recap_cover_card()}
          </Link>
        </div>
      </section>

      <section
        aria-labelledby="recap-cover-download"
        className="flex w-full flex-col items-center gap-6"
      >
        <h2 id="recap-cover-download" className="season-share-headline text-3xl text-balance">
          {own ? m.recap_cover_download_title_own() : m.recap_cover_download_title_other()}
        </h2>
        <img
          src={image}
          alt={m.recap_cover_image_alt({ name: player.name, year: season.year })}
          width={1200}
          height={630}
          loading="lazy"
          className="aspect-1200/630 w-full max-w-3xl rounded-2xl bg-muted shadow-xl ring-1 ring-border"
        />
        <div className="flex flex-wrap justify-center gap-3">
          <a
            href={image}
            download={storyScreenFileName(player.login, season.year, "summary")}
            onClick={() =>
              trackRecapEventOnce(
                season.year,
                { name: "recap_image_downloaded", login: player.login, image: "summary" },
                "cover:summary"
              )
            }
            className={buttonVariants()}
          >
            <Download aria-hidden />
            {m.recap_cover_download()}
          </a>
          <RecapShareButton
            input={shareInput}
            buttonClassName={buttonVariants({ variant: "outline" })}
          />
        </div>
      </section>
    </main>
  )
}
