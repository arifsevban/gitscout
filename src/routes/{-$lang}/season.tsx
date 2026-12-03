import { createFileRoute, redirect } from "@tanstack/react-router"

import { recapPath } from "@/helpers/recap-path"

/** The old address of the recap link; it moved to /recap and sends everyone there for good, query and all. */
export const Route = createFileRoute("/{-$lang}/season")({
  beforeLoad: ({ location }) => {
    throw redirect({ href: recapPath(location.pathname, location.searchStr), statusCode: 301 })
  }
})
