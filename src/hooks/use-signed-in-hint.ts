import { useEffect } from "react"

import type { PublicViewer } from "@/lib/auth.functions"
import { rememberSignedIn } from "@/helpers/signed-in-hint"

/** `undefined` means there is no answer yet or the request failed; the last known answer is kept then. */
export function useSignedInHint(viewer: PublicViewer | null | undefined): void {
  const signedIn = viewer === undefined ? undefined : viewer !== null

  useEffect(() => {
    if (signedIn !== undefined) rememberSignedIn(signedIn)
  }, [signedIn])
}
