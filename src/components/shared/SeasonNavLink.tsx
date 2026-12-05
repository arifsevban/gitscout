import type { ComponentProps } from "react"

import { Link } from "@tanstack/react-router"

import { getLangParam } from "@/helpers/localized-url"

import { useViewer } from "@/hooks/use-viewer"

/**
 * The menus' recap link. A signed-in person goes straight to their own recap with the story playing: signing in
 * makes their card, so the recap is there. Everyone else goes to the recap's home page to enter a name.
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
        state={{ recapFrom: "header" }}
      />
    )
  }
  return <Link {...props} to="/{-$lang}/recap" params={{ lang }} state={{ recapEntry: "header" }} />
}
