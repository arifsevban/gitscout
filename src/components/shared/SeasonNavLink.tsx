import type { ComponentProps } from "react"

import { Link } from "@tanstack/react-router"

import { RECAP_YEAR } from "@/constants/recap.constants"

import { getLangParam } from "@/helpers/localized-url"
import { hasWatchedRecap } from "@/helpers/recap-watched"

import { useViewer } from "@/hooks/use-viewer"

/**
 * The menus' recap link. A signed-in person goes to their own recap: signing in makes their card, so the recap is
 * there. The first time, the story opens at once, held on its first screen until they start it; once this browser
 * has opened it, the link opens the recap's page instead, where it can be watched again. Everyone else goes to the
 * recap's home page to enter a name.
 */
export function SeasonNavLink(props: Omit<ComponentProps<"a">, "href">) {
  const { data: viewer } = useViewer()
  const lang = getLangParam()
  if (viewer) {
    return (
      <Link
        {...props}
        to="/{-$lang}/u/$username/recap"
        params={{ lang, username: viewer.login }}
        search={{}}
        // Read on the click, not while rendering: the server draws this link without the browser's storage.
        state={() => (hasWatchedRecap(viewer.login, RECAP_YEAR) ? {} : { recapFrom: "header" })}
      />
    )
  }
  return <Link {...props} to="/{-$lang}/recap" params={{ lang }} state={{ recapEntry: "header" }} />
}
