import { toast } from "sonner"

/**
 * Keeps a handled failure visible: the console gets a new Error naming what was being done, with the
 * original as its cause. Use it where the user is told another way (a form error, a fallback).
 */
export function reportError(error: unknown, context: string): void {
  console.error(new Error(context, { cause: error }))
}

/**
 * Reports the failure and shows `message` as an error toast. It does not filter anything: a rejection
 * that is the user's own choice (closing the share sheet) is checked by the caller first.
 */
export function reportAndToast(error: unknown, message: string, context: string): void {
  reportError(error, context)
  toast.error(message)
}
