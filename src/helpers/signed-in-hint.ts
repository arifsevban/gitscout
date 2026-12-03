import { SIGNED_IN_HINT } from "@/constants/account.constants"

const { storageKey, attribute } = SIGNED_IN_HINT

/** Runs in `<head>` before the first paint. Reading storage throws where it is blocked; the page then starts signed out. */
export const signedInHintScript = `try{if(localStorage.getItem("${storageKey}"))document.documentElement.setAttribute("${attribute}","")}catch(e){}`

/** Remembers the latest answer for the next page load and keeps `<html>` in step with it. */
export function rememberSignedIn(signedIn: boolean): void {
  document.documentElement.toggleAttribute(attribute, signedIn)
  try {
    if (signedIn) localStorage.setItem(storageKey, "1")
    else localStorage.removeItem(storageKey)
  } catch {
    // Storage is blocked or full: nothing is remembered, so the header may move once on the next load.
  }
}

/** The hint the head script set, for code that can start early; only in the browser. */
export function readSignedInHint(): boolean {
  return document.documentElement.hasAttribute(attribute)
}
