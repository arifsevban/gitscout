import type { SignInFailureReason } from "@/schemas/analytics.schema"

/** GitHub codes are shorter than this; longer input is refused before it reaches Supabase. */
const MAX_CODE_LENGTH = 512

/** The error GitHub (and Supabase after it) sends back when the person presses Cancel on the consent screen. */
const DENIED_ERROR = "access_denied"

export type CallbackStart =
  { code: string } | { reason: Extract<SignInFailureReason, "denied" | "no_code"> }

/**
 * Reads GitHub's way back before anything is exchanged: a usable code, or why there isn't one. A missing or
 * oversized code with `error=access_denied` is the person's own Cancel; anything else is counted as `no_code`.
 */
export function readCallback(params: URLSearchParams): CallbackStart {
  const code = params.get("code")
  if (code && code.length <= MAX_CODE_LENGTH) return { code }
  return { reason: params.get("error") === DENIED_ERROR ? "denied" : "no_code" }
}

/** The login page's message for a failed sign-in: a Cancel isn't an error, so it reads differently. */
export function loginErrorFor(reason: SignInFailureReason): "cancelled" | "failed" {
  return reason === "denied" ? "cancelled" : "failed"
}
