import { useSyncExternalStore } from "react"

import { Link } from "@tanstack/react-router"
import {
  Download,
  FileText,
  ImageIcon,
  Link2,
  Share2,
  Smartphone,
  Snowflake,
  Swords,
  Trophy
} from "lucide-react"
import { cn } from "cn"
import { toast } from "sonner"

import type { CARD_SHARE_TARGETS } from "@/schemas/analytics.schema"

import { trackEvent } from "@/lib/analytics"
import { reportAndToast } from "@/lib/report-error"
import { getLangParam, localizedUrl } from "@/helpers/localized-url"

import { Button, buttonVariants } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu"
import { Linkedin } from "@/components/ui/svgs/linkedin"
import { X } from "@/components/ui/svgs/x"
import { XDark } from "@/components/ui/svgs/xDark"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { linkedInShareUrl } from "@/features/scout/helpers/linkedin-share-url"
import { shareText } from "@/features/scout/helpers/share-text"
import type { PlayerDetail } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

type CardActionsProps = {
  player: PlayerDetail
  onDownload: () => Promise<void>
  isDownloading: boolean
  onCopyImage: () => Promise<"copied" | "downloaded" | "skipped">
  isCopying: boolean
  /** Id of the ready-made share texts section further down the page. */
  shareTextsId: string
}

const noop = () => () => {}

/** Whether the browser has a system share sheet; always false on the server so hydration matches. */
function useCanShareNatively() {
  return useSyncExternalStore(
    noop,
    () => typeof navigator.share === "function",
    () => false
  )
}

export function CardActions({
  player,
  onDownload,
  isDownloading,
  onCopyImage,
  isCopying,
  shareTextsId
}: CardActionsProps) {
  const canShareNatively = useCanShareNatively()
  const track = (target: (typeof CARD_SHARE_TARGETS)[number]) =>
    trackEvent({ name: "card_shared", login: player.login, target })

  const handleDownload = () => {
    onDownload()
      .then(() => trackEvent({ name: "card_downloaded", login: player.login }))
      .catch((error: unknown) =>
        reportAndToast(error, m.download_failed(), "Could not download the card image")
      )
  }

  // The short X text already ends with the card's link, so no target adds the URL a second time.
  const text = () => shareText(player, "x", getLocale())
  // Canonical card URL: no query string, in the page's language.
  const cardUrl = () => localizedUrl(`/u/${player.login}`, getLocale())

  const openUrl = (target: "x" | "linkedin", url: string) => {
    track(target)
    window.open(url, "_blank", "noopener,noreferrer")
  }

  const shareOnX = () =>
    openUrl("x", `https://x.com/intent/post?${new URLSearchParams({ text: text() }).toString()}`)

  // The longer LinkedIn text carries the card's link, so the card's OG image becomes the preview.
  const shareOnLinkedin = () =>
    openUrl("linkedin", linkedInShareUrl(shareText(player, "linkedin", getLocale())))

  const shareNatively = () => {
    track("native")
    navigator.share({ text: text() }).catch((error: unknown) => {
      // Closing the share sheet rejects with AbortError; that's the user's choice, not a failure.
      if (error instanceof DOMException && error.name === "AbortError") return
      reportAndToast(error, m.share_failed(), "Could not open the share sheet")
    })
  }

  // An invite to the duel picker with this card already in the home corner; the friend adds theirs.
  const challenge = () => {
    track("challenge")
    const url = `${localizedUrl("/vs", getLocale())}?${new URLSearchParams({ left: player.login, challenge: "1" }).toString()}`
    const message = m.challenge_share_text({ name: player.name })
    if (canShareNatively) {
      navigator.share({ text: message, url }).catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return
        reportAndToast(error, m.share_failed(), "Could not open the share sheet")
      })
      return
    }
    navigator.clipboard
      .writeText(`${message} ${url}`)
      .then(() => toast.success(m.challenge_copied()))
      .catch((error: unknown) =>
        reportAndToast(error, m.duel_link_failed(), "Could not copy the challenge link")
      )
  }

  const copyLink = () => {
    track("link")
    navigator.clipboard
      .writeText(cardUrl())
      .then(() => toast.success(m.duel_link_copied()))
      .catch((error: unknown) =>
        reportAndToast(error, m.duel_link_failed(), "Could not copy the card link")
      )
  }

  const copyImage = () => {
    track("image")
    onCopyImage()
      .then((result) => {
        if (result === "copied") toast.success(m.card_copied())
        if (result === "downloaded") toast.success(m.duel_image_downloaded())
      })
      .catch((error: unknown) =>
        reportAndToast(error, m.duel_image_failed(), "Could not copy the card image")
      )
  }

  const showTexts = () => {
    document.getElementById(shareTextsId)?.scrollIntoView({ behavior: "smooth", block: "start" })
  }

  return (
    <div className="flex flex-wrap justify-center gap-2">
      {/* Download and share read from their icons alone, which leaves room for the labelled links. */}
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              variant="default"
              size="icon"
              className="size-8"
              onClick={handleDownload}
              disabled={isDownloading}
              aria-label={isDownloading ? m.download_preparing() : m.download()}
            />
          }
        >
          <Download aria-hidden />
        </TooltipTrigger>
        <TooltipContent>{isDownloading ? m.download_preparing() : m.download()}</TooltipContent>
      </Tooltip>
      <DropdownMenu>
        <Tooltip>
          <TooltipTrigger
            render={
              <DropdownMenuTrigger
                className={cn(buttonVariants({ variant: "outline", size: "icon" }), "size-8")}
                aria-label={m.share()}
              />
            }
          >
            <Share2 aria-hidden />
          </TooltipTrigger>
          <TooltipContent>{m.share()}</TooltipContent>
        </Tooltip>
        <DropdownMenuContent align="center" className="w-auto overscroll-contain whitespace-nowrap">
          {canShareNatively ? (
            <>
              <DropdownMenuItem onClick={shareNatively}>
                <Smartphone aria-hidden />
                {m.share_native()}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
            </>
          ) : null}
          <DropdownMenuItem onClick={challenge}>
            <Trophy aria-hidden />
            {m.challenge_friend()}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={shareOnX}>
            <X aria-hidden className="dark:hidden" />
            <XDark aria-hidden className="hidden dark:block" />
            {m.share_on_x()}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={shareOnLinkedin}>
            <Linkedin aria-hidden />
            {m.share_on_linkedin()}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={copyLink}>
            <Link2 aria-hidden />
            {m.duel_copy_link()}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={copyImage} disabled={isCopying}>
            <ImageIcon aria-hidden />
            {isCopying ? m.duel_copying_image() : m.duel_copy_image()}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={showTexts}>
            <FileText aria-hidden />
            {m.share_ready_texts()}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Link
        to="/{-$lang}/vs"
        params={{ lang: getLangParam() }}
        search={{ left: player.login }}
        className={buttonVariants({ variant: "outline", size: "sm" })}
      >
        <Swords aria-hidden />
        {m.duel_button()}
      </Link>
      <Link
        to="/{-$lang}/u/$username/recap"
        params={{ lang: getLangParam(), username: player.login }}
        className={buttonVariants({ variant: "outline", size: "sm" })}
      >
        <Snowflake aria-hidden />
        {m.nav_season()}
      </Link>
    </div>
  )
}
