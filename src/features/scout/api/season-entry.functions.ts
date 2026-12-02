import { createServerFn } from "@tanstack/react-start"
import { setResponseHeader } from "@tanstack/react-start/server"

import { getCurrentViewer } from "@/lib/auth.functions"

import { getScoredPlayer } from "@/features/scout/api/player-store"

/** Where the season link takes the signed-in person; null when nobody is signed in. */
export type SeasonEntry = { login: string; hasCard: boolean } | null

/**
 * The season link's destination: the signed-in person's own report, or their profile when they have no card
 * yet (the profile offers to make one). Personal, so never cached.
 */
export const getSeasonEntry = createServerFn({ method: "GET" }).handler(
  async (): Promise<SeasonEntry> => {
    setResponseHeader("Cache-Control", "private, no-store")
    const viewer = await getCurrentViewer()
    if (!viewer) return null
    const card = await getScoredPlayer(viewer.login)
    return { login: viewer.login, hasCard: card !== null }
  }
)
