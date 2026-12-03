import { createFileRoute, redirect } from "@tanstack/react-router"

import { recapPath } from "@/helpers/recap-path"

/** The old address of a player's year recap; it moved to /u/<login>/recap and sends everyone there for good, query and all. */
export const Route = createFileRoute("/{-$lang}/u/$username_/season")({
  beforeLoad: ({ location }) => {
    throw redirect({ href: recapPath(location.pathname, location.searchStr), statusCode: 301 })
  }
})
