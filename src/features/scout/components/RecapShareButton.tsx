import { useEffect, useId, useRef, useState } from "react"

import { Copy, ImageDown, Share2 } from "lucide-react"
import { cn } from "cn"
import { toast } from "sonner"

import { trackRecapEventOnce } from "@/lib/analytics"
import { reportAndToast, reportError } from "@/lib/report-error"

import { Linkedin } from "@/components/ui/svgs/linkedin"
import { XDark } from "@/components/ui/svgs/xDark"
import { linkedInShareUrl } from "@/features/scout/helpers/linkedin-share-url"
import { seasonShareText } from "@/features/scout/helpers/season-share-text"
import type { SeasonShareInput } from "@/features/scout/helpers/season-share-text"
import { xIntentUrl } from "@/features/scout/helpers/share-urls"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

type RecapShareButtonProps = {
  input: SeasonShareInput
  /** The story's finale offers its summary image in the list too; saving reuses the per-screen path. */
  onSaveSummary?: () => void
  className?: string
}

/**
 * One "Share" button for the recap. Phones get their own share sheet with the ready-made text and link;
 * elsewhere a small list offers X, LinkedIn (with the longer text) and copying the text.
 */
export function RecapShareButton({ input, onSaveSummary, className }: RecapShareButtonProps) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const listId = useId()
  const locale = getLocale()
  const login = input.card.login
  // Sharing again in the same session doesn't add a count; a past year's recap sends nothing.
  const track = (target: "native" | "x" | "linkedin" | "copy") =>
    trackRecapEventOnce(input.season.year, { name: "recap_shared", login, target }, target)

  // The list closes on a click anywhere else.
  useEffect(() => {
    if (!open) return
    const close = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener("pointerdown", close)
    return () => document.removeEventListener("pointerdown", close)
  }, [open])

  // The list takes focus as it opens, so the keyboard lands on its first choice.
  useEffect(() => {
    if (open) listRef.current?.querySelector("button")?.focus()
  }, [open])

  const close = (returnFocus: boolean) => {
    setOpen(false)
    if (returnFocus) buttonRef.current?.focus()
  }

  /** Copies the text; resolves to whether it worked, having said so either way. */
  const copy = (text: string, done: string) =>
    navigator.clipboard.writeText(text).then(
      () => {
        toast.success(done)
        return true
      },
      (error: unknown) => {
        reportAndToast(error, m.share_copy_failed(), "Could not copy the recap text")
        return false
      }
    )

  const share = async () => {
    const native = matchMedia("(pointer: coarse)").matches && "share" in navigator
    if (!native) {
      setOpen(!open)
      return
    }
    try {
      await navigator.share({ text: seasonShareText(input, "x", locale) })
      track("native")
    } catch (error) {
      // Closing the sheet is a choice; anything else falls back to the list.
      if (error instanceof DOMException && error.name === "AbortError") return
      reportError(error, "Could not open the share sheet for the recap")
      setOpen(true)
    }
  }

  const onX = () => {
    const text = seasonShareText(input, "x", locale)
    window.open(xIntentUrl({ text }), "_blank", "noopener,noreferrer")
    track("x")
    close(true)
  }

  const onLinkedIn = () => {
    close(true)
    const text = seasonShareText(input, "linkedin", locale)
    window.open(linkedInShareUrl(text), "_blank", "noopener,noreferrer")
    track("linkedin")
  }

  const onCopy = async () => {
    close(true)
    if (await copy(seasonShareText(input, "linkedin", locale), m.share_copied())) {
      track("copy")
    }
  }

  const item =
    "flex min-h-11 w-full items-center gap-2 rounded-md px-3 text-start text-sm font-medium outline-none hover:bg-white/10 focus-visible:ring-[3px] focus-visible:ring-ring"

  return (
    <div
      ref={rootRef}
      className={cn("relative", className)}
      onKeyDown={(event) => {
        // Esc closes the list, not the story around it.
        if (event.key !== "Escape" || !open) return
        event.stopPropagation()
        event.preventDefault()
        close(true)
      }}
      onBlur={(event) => {
        if (open && !rootRef.current?.contains(event.relatedTarget)) setOpen(false)
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        onClick={() => void share()}
        aria-expanded={open}
        aria-controls={listId}
        className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-(--accent) px-6 font-bold text-black outline-none focus-visible:ring-4 focus-visible:ring-white/60"
      >
        <Share2 aria-hidden className="size-4" />
        {m.recap_share()}
      </button>
      {open ? (
        <div
          ref={listRef}
          id={listId}
          // The list opens upwards and may be wider than the button; it keeps its own width.
          className="absolute bottom-full left-0 z-20 mb-2 flex w-max min-w-full flex-col gap-0.5 rounded-xl bg-neutral-900 p-1.5 text-white shadow-xl ring-1 ring-white/10"
        >
          <button type="button" className={item} onClick={onX}>
            <XDark aria-hidden className="size-4" />
            {m.share_on_x()}
          </button>
          <button type="button" className={item} onClick={onLinkedIn}>
            <Linkedin aria-hidden className="size-4" />
            {m.share_on_linkedin()}
          </button>
          <button type="button" className={item} onClick={() => void onCopy()}>
            <Copy aria-hidden className="size-4" />
            {m.share_copy()}
          </button>
          {onSaveSummary ? (
            <button
              type="button"
              className={item}
              onClick={() => {
                close(true)
                onSaveSummary()
              }}
            >
              <ImageDown aria-hidden className="size-4" />
              {m.season_story_share_summary()}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
