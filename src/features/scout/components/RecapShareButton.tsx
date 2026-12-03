import { useEffect, useId, useRef, useState } from "react"

import { Copy, ImageDown, Share2 } from "lucide-react"
import { cn } from "cn"
import { toast } from "sonner"

import { trackEvent } from "@/lib/analytics"

import { Button } from "@/components/ui/button"
import { Linkedin } from "@/components/ui/svgs/linkedin"
import { XDark } from "@/components/ui/svgs/xDark"
import { SHARE_TARGETS } from "@/features/scout/constants/share.constants"
import { seasonRecapUrl, seasonShareText } from "@/features/scout/helpers/season-share-text"
import type { SeasonShareInput } from "@/features/scout/helpers/season-share-text"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

type RecapShareButtonProps = {
  input: SeasonShareInput
  /** "page" uses the site's buttons and opens downwards; "story" is the finale's own button, opening up. */
  variant: "page" | "story"
  /** The story's finale offers its summary image in the list too; saving reuses the per-screen path. */
  onSaveSummary?: () => void
  className?: string
}

const linkedInTarget = SHARE_TARGETS.find((target) => target.id === "linkedin")

/**
 * One "Share" button for the recap. Phones get their own share sheet with the ready-made text and link;
 * elsewhere a small list offers X, LinkedIn (the longer text is copied, since LinkedIn takes only a link)
 * and copying the text.
 */
export function RecapShareButton({
  input,
  variant,
  onSaveSummary,
  className
}: RecapShareButtonProps) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const listId = useId()
  const locale = getLocale()
  const login = input.card.login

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
      () => {
        toast.error(m.share_copy_failed())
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
      trackEvent({ name: "card_shared", login, target: "native" })
    } catch (error) {
      // Closing the sheet is a choice; anything else falls back to the list.
      if (error instanceof DOMException && error.name === "AbortError") return
      setOpen(true)
    }
  }

  const onX = () => {
    const text = seasonShareText(input, "x", locale)
    window.open(
      `https://twitter.com/intent/tweet?${new URLSearchParams({ text }).toString()}`,
      "_blank",
      "noopener,noreferrer"
    )
    trackEvent({ name: "card_shared", login, target: "x" })
    close(true)
  }

  const onLinkedIn = async () => {
    close(true)
    // LinkedIn's share page takes only a link, so the post's text goes to the clipboard to paste there.
    // The tab opens within the tap (later, browsers block it) and closes again if the copy fails.
    const tab = window.open("", "_blank")
    if (tab) tab.opener = null
    const copied = await copy(seasonShareText(input, "linkedin", locale), m.share_linkedin_copied())
    if (!copied || !linkedInTarget) {
      tab?.close()
      return
    }
    const url = linkedInTarget.buildUrl(seasonRecapUrl(login, input.season.year, locale))
    if (tab) tab.location.href = url
    else window.open(url, "_blank", "noopener,noreferrer")
    trackEvent({ name: "card_shared", login, target: "linkedin" })
  }

  const onCopy = async () => {
    close(true)
    if (await copy(seasonShareText(input, "linkedin", locale), m.share_copied())) {
      trackEvent({ name: "card_shared", login, target: "copy_linkedin" })
    }
  }

  const story = variant === "story"
  const item =
    "flex min-h-11 w-full items-center gap-2 rounded-md px-3 text-start text-sm font-medium outline-none hover:bg-white/10 focus-visible:ring-[3px] focus-visible:ring-ring/50"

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
      {story ? (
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
      ) : (
        <Button
          ref={buttonRef}
          variant="secondary"
          className="w-full"
          onClick={() => void share()}
          aria-expanded={open}
          aria-controls={listId}
        >
          <Share2 aria-hidden />
          {m.recap_share()}
        </Button>
      )}
      {open ? (
        <div
          ref={listRef}
          id={listId}
          className={cn(
            "absolute z-20 flex flex-col gap-0.5 rounded-xl bg-neutral-900 p-1.5 text-white shadow-xl ring-1 ring-white/10",
            // In the story the button is half the row; the list keeps its own width.
            story ? "bottom-full left-0 mb-2 w-max min-w-full" : "inset-x-0 top-full mt-2"
          )}
        >
          <button type="button" className={item} onClick={onX}>
            <XDark aria-hidden className="size-4" />
            {m.share_on_x()}
          </button>
          <button type="button" className={item} onClick={() => void onLinkedIn()}>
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
