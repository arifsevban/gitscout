import { useCallback, useEffect } from "react"

import {
  useCanGoBack,
  useHydrated,
  useLocation,
  useNavigate,
  useRouter
} from "@tanstack/react-router"

import { trackRecapEventOnce } from "@/lib/analytics"
import { getLangParam } from "@/helpers/localized-url"

import { useViewer } from "@/hooks/use-viewer"

import { SeasonPageSkeleton } from "@/features/scout/components/SeasonPageSkeleton"
import { SeasonStory } from "@/features/scout/components/SeasonStory"
import type { SeasonStoryScreenId } from "@/features/scout/constants/season-story.constants"
import { sameLogin } from "@/features/scout/helpers/same-login"
import { SEASON_YEAR } from "@/features/scout/helpers/season"
import { useSeason } from "@/features/scout/hooks/use-season"

type SeasonPageProps = {
  username: string
  /** A past season to show; the current one when missing. */
  year?: number
  /** The story screen from the address (`?s=`). */
  screen?: SeasonStoryScreenId
}

/** Whose report it is: the person's own reads "you", anyone else's reads "they". */
type Voice = "own" | "other"

export function SeasonPage({ username, year, screen }: SeasonPageProps) {
  const { data } = useSeason(username, year)
  const { player, season } = data
  const lang = getLangParam()
  const navigate = useNavigate()
  const router = useRouter()
  // True once the person got here by moving around the site; false on a shared link opened cold.
  const canGoBack = useCanGoBack()
  const from = useLocation({ select: (location) => location.state.recapFrom ?? "link" })
  const { data: viewer } = useViewer()
  // The viewer arrives after the first paint; until then the story reads in the third person.
  const voice: Voice = sameLogin(viewer?.login, player.login) ? "own" : "other"
  const shareInput = { card: data.card, season, standing: data.standing, final: data.final }
  // The story only runs in the browser. The server draws its loading frame, so a shared link opened cold
  // shows the story's shape from the first paint instead of a page that vanishes under it.
  const hydrated = useHydrated()

  useEffect(() => {
    if (!hydrated) return
    trackRecapEventOnce(season.year, {
      name: "recap_story_opened",
      login: player.login,
      from
    })
  }, [hydrated, season.year, player.login, from])

  // Closing leaves the story where the person came from. A shared link opened cold goes on to the recap's
  // home page, where they can make their own; a past season, which that page does not show, goes to the
  // person's profile.
  const closeStory = () => {
    if (canGoBack) {
      router.history.back()
      return
    }
    if (season.year === SEASON_YEAR) {
      void navigate({ to: "/{-$lang}/recap", params: { lang }, replace: true })
      return
    }
    void navigate({
      to: "/{-$lang}/u/$username",
      params: { lang, username: player.login },
      replace: true
    })
  }

  // The address follows the story without adding to the history, so Back still leaves the recap.
  const showScreen = useCallback(
    (next: SeasonStoryScreenId) => {
      void navigate({
        to: ".",
        search: (previous) => ({ ...previous, s: next }),
        replace: true,
        resetScroll: false
      })
    },
    [navigate]
  )

  if (!hydrated) return <SeasonPageSkeleton />

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col outline-none"
    >
      <SeasonStory
        report={data}
        voice={voice}
        occasion={null}
        onClose={closeStory}
        // Browsers only let sound start after a tap; a cold link starts quiet with the switch at hand.
        startMuted={!canGoBack}
        shareInput={shareInput}
        initialScreen={screen}
        onScreenChange={showScreen}
      />
    </main>
  )
}
