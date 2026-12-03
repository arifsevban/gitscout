import { PROFILE_SETUP_DISMISSED_KEY } from "@/features/scout/constants/profile-setup.constants"

const listeners = new Set<() => void>()

/** Whether the setup box was closed in this browser. Blocked storage counts as not closed. */
export function readSetupDismissed(): boolean {
  try {
    return localStorage.getItem(PROFILE_SETUP_DISMISSED_KEY) === "1"
  } catch {
    return false
  }
}

/** Remembers that the box was closed, so it isn't offered again in this browser. */
export function dismissSetup(): void {
  try {
    localStorage.setItem(PROFILE_SETUP_DISMISSED_KEY, "1")
  } catch {
    // Blocked or full storage: the box stays closed for this visit and may be offered again next time.
  }
  for (const listener of listeners) listener()
}

/** Subscription for `useSyncExternalStore`: other tabs report through the storage event. */
export function subscribeSetupDismissed(listener: () => void): () => void {
  listeners.add(listener)
  window.addEventListener("storage", listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener("storage", listener)
  }
}
