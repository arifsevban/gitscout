import { createServerFn } from "@tanstack/react-start"
import { setResponseHeader } from "@tanstack/react-start/server"
import { z } from "zod"

import { getCurrentViewer } from "@/lib/auth.functions"

import { getOwnedRepoFields } from "@/features/scout/api/player-store"
import { documenterNeed, repoChecks } from "@/features/scout/helpers/repo-checks"
import type { RepoReport } from "@/features/scout/helpers/repo-checks"
import { sameLogin } from "@/features/scout/helpers/same-login"

/** The repo checklist, only for the profile's signed-in owner; anyone else gets an empty report. */
export const getRepoChecks = createServerFn({ method: "GET" })
  .validator(z.object({ login: z.string() }))
  .handler(async ({ data }): Promise<RepoReport> => {
    setResponseHeader("Cache-Control", "private, no-store")
    const viewer = await getCurrentViewer()
    if (!viewer || !sameLogin(viewer.login, data.login)) return { repos: [], documenterNeed: null }
    const repos = await getOwnedRepoFields(viewer.login)
    return { repos: repoChecks(viewer.login, repos), documenterNeed: documenterNeed(repos) }
  })
