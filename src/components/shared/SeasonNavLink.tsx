import type { ComponentProps } from "react"

import { Link } from "@tanstack/react-router"

import { getLangParam } from "@/helpers/localized-url"

/** The menus' recap link: the recap's home page, the same for everyone. */
export function SeasonNavLink(props: Omit<ComponentProps<"a">, "href">) {
  return (
    <Link
      {...props}
      to="/{-$lang}/recap"
      params={{ lang: getLangParam() }}
      state={{ recapEntry: "header" }}
    />
  )
}
