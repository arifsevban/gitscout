import { useState, useSyncExternalStore } from "react"

import { useSearch } from "@tanstack/react-router"

import { useViewer } from "@/hooks/use-viewer"

import {
  dismissSetup,
  readSetupDismissed,
  subscribeSetupDismissed
} from "@/features/scout/helpers/profile-setup-dismissal"

/**
 * Whether the profile setup box is offered on this profile: to its signed-in owner who hasn't picked a team yet and
 * hasn't closed the box in this browser. Once shown it stays until closed, even after the first step fills the team.
 * In development `?setup=preview` shows it on any profile without saving anything.
 */
export function useProfileSetupOffer(login: string) {
  const { data: viewer } = useViewer()
  const search: Record<string, unknown> = useSearch({ strict: false })
  const preview = import.meta.env.DEV && search.setup === "preview"
  // Hidden on the server and during hydration; storage is read only in the browser.
  const dismissed = useSyncExternalStore(subscribeSetupDismissed, readSetupDismissed, () => true)
  const [shown, setShown] = useState(false)
  const [closed, setClosed] = useState(false)

  const isOwner = viewer?.login.toLowerCase() === login.toLowerCase()
  const offered = preview || (isOwner && viewer.favoriteTeam === null && !dismissed)
  // Latched during render so saving the team doesn't make the box vanish mid-setup.
  if (offered && !shown && !closed) setShown(true)

  const close = () => {
    setClosed(true)
    setShown(false)
    if (!preview) dismissSetup()
  }

  return { open: shown && !closed, preview, viewer: viewer ?? null, close }
}
