import { createServerFn } from "@tanstack/react-start"
import { setResponseHeader } from "@tanstack/react-start/server"

import { getCurrentViewer } from "@/lib/auth.functions"

import { getYearEndCards } from "@/features/scout/api/year-card-store"
import type { YearCard } from "@/features/scout/types/year-card.types"

/** The signed-in person's kept year-end cards; never cached between people. */
export const getMyYearCards = createServerFn({ method: "GET" }).handler(
  async (): Promise<YearCard[]> => {
    setResponseHeader("Cache-Control", "private, no-store")
    const viewer = await getCurrentViewer()
    return viewer ? getYearEndCards(viewer.githubId, viewer.login) : []
  }
)
