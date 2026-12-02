import type { ComponentProps } from "react"

import { Link } from "@tanstack/react-router"

import { getLangParam } from "@/helpers/localized-url"

import { useViewer } from "@/hooks/use-viewer"

/**
 * The menus' season link. Signed in, it opens the person's own report at once; otherwise it goes to
 * /season, which sends them through the GitHub sign-in and back to their report.
 */
export function SeasonNavLink(props: Omit<ComponentProps<"a">, "href">) {
  const lang = getLangParam()
  const { data: viewer } = useViewer()

  return viewer ? (
    <Link
      {...props}
      to="/{-$lang}/u/$username/season"
      params={{ lang, username: viewer.login }}
      search={{}}
    />
  ) : (
    <Link {...props} to="/{-$lang}/season" params={{ lang }} />
  )
}
