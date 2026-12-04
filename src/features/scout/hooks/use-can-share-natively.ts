import { useSyncExternalStore } from "react"

const noop = () => () => {}

/** Whether the browser has a system share sheet; always false on the server so hydration matches. */
export function useCanShareNatively() {
  return useSyncExternalStore(
    noop,
    () => typeof navigator.share === "function",
    () => false
  )
}
