import { useEffect, useRef, useState } from "react"
import type { ReactNode, Ref } from "react"

import { ChevronLeft, ChevronRight, Download } from "lucide-react"
import { Radio } from "@base-ui/react/radio"
import { RadioGroup } from "@base-ui/react/radio-group"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from "@/components/ui/dialog"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { CARD_OCCASIONS } from "@/features/scout/constants/card-occasion.constants"
import type { CardOccasion } from "@/features/scout/types/card-preview.types"
import * as m from "@/paraglide/messages.js"

/** One image the season page can save, with a copy of it to preview in the dialog. */
export type SeasonDownload = {
  id: string
  label: string
  /** The image's own size in CSS pixels; the preview scales it down to fit. */
  width: number
  height: number
  preview: ReactNode
  onSelect: () => Promise<void>
  busy: boolean
}

/** The card face shown on every season image, in the order offered: null is the real card. */
export type SeasonFaces = {
  value: CardOccasion | null
  options: readonly (CardOccasion | null)[]
  onChange: (face: CardOccasion | null) => void
}

type SeasonDownloadDialogProps = {
  downloads: SeasonDownload[]
  faces: SeasonFaces
  triggerRef?: Ref<HTMLButtonElement>
}

const REAL_FACE = "real"

/**
 * A button that opens the season's images: the picked one large enough to read, the others as small tiles
 * under it, so every format stays in sight.
 */
export function SeasonDownloadDialog({ downloads, faces, triggerRef }: SeasonDownloadDialogProps) {
  const [selected, setSelected] = useState(downloads[0]?.id ?? "")
  const index = Math.max(
    0,
    downloads.findIndex((item) => item.id === selected)
  )
  const choice = downloads[index]
  const busy = downloads.some((item) => item.busy)
  // Wraps at both ends, so neither arrow is ever disabled.
  const step = (direction: 1 | -1) => {
    const next = downloads[(index + direction + downloads.length) % downloads.length]
    if (next) setSelected(next.id)
  }

  return (
    <Dialog>
      <DialogTrigger ref={triggerRef} render={<Button size="sm" className="w-full" />}>
        <Download aria-hidden />
        {m.season_download()}
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{m.season_download_title()}</DialogTitle>
          <DialogDescription>{m.season_download_hint()}</DialogDescription>
        </DialogHeader>

        <Tabs
          value={faces.value ?? REAL_FACE}
          onValueChange={(value) => {
            faces.onChange(faces.options.find((face) => face === value) ?? null)
          }}
        >
          <TabsList aria-label={m.season_download_face()}>
            {faces.options.map((face) => (
              <TabsTrigger key={face ?? REAL_FACE} value={face ?? REAL_FACE}>
                {face ? CARD_OCCASIONS[face].chip() : m.occasion_real()}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        {choice ? (
          // Phones: the image takes the full width and the arrows sit on it; wider screens leave them room.
          <div className="relative -mx-2 flex h-[min(60dvh,30rem)] items-center justify-center sm:mx-0 sm:h-[min(46dvh,30rem)] sm:rounded-lg sm:bg-muted/40 sm:px-12 sm:py-3">
            <FittedPreview key={choice.id} item={choice} />
            <Button
              variant="outline"
              size="icon"
              aria-label={m.season_download_previous()}
              onClick={() => step(-1)}
              className="absolute top-1/2 left-2 -translate-y-1/2 rounded-full bg-background/80 backdrop-blur"
            >
              <ChevronLeft aria-hidden />
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label={m.season_download_next()}
              onClick={() => step(1)}
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full bg-background/80 backdrop-blur"
            >
              <ChevronRight aria-hidden />
            </Button>
          </div>
        ) : null}

        <RadioGroup
          value={selected}
          onValueChange={(value) => setSelected(String(value))}
          aria-label={m.season_download_title()}
          // Four equal columns: every tile fits on a phone, and the padding leaves room for the picked ring.
          className="grid grid-cols-4 items-end gap-2 p-2 sm:flex sm:justify-center sm:gap-5"
        >
          {downloads.map((item) => (
            <PreviewTile key={item.id} item={item} checked={item.id === selected} />
          ))}
        </RadioGroup>

        <DialogFooter>
          <Button disabled={busy || !choice} onClick={() => void choice?.onSelect()}>
            <Download aria-hidden />
            {busy ? m.download_preparing() : m.download()}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Scales an image's copy to fit its box, whichever side is the tighter one. */
function useFitScale(width: number, height: number) {
  const boxRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0)

  useEffect(() => {
    const box = boxRef.current
    if (!box) return
    const observer = new ResizeObserver(([entry]) => {
      if (entry)
        setScale(Math.min(entry.contentRect.width / width, entry.contentRect.height / height))
    })
    observer.observe(box)
    return () => observer.disconnect()
  }, [width, height])

  return { boxRef, scale }
}

function ScaledCopy({ item, scale }: { item: SeasonDownload; scale: number }) {
  return (
    <div
      className="absolute top-1/2 left-1/2 origin-center"
      style={{
        width: item.width,
        height: item.height,
        transform: `translate(-50%, -50%) scale(${scale})`,
        visibility: scale ? "visible" : "hidden"
      }}
    >
      {item.preview}
    </div>
  )
}

/** The picked image, as large as the stage allows, so its text can be read before saving. */
function FittedPreview({ item }: { item: SeasonDownload }) {
  const { boxRef, scale } = useFitScale(item.width, item.height)
  return (
    <div ref={boxRef} aria-hidden inert className="relative size-full">
      <div
        className="absolute top-1/2 left-1/2 -translate-1/2 overflow-hidden rounded-md shadow-lg"
        style={{ width: item.width * scale, height: item.height * scale }}
      >
        <ScaledCopy item={item} scale={scale} />
      </div>
    </div>
  )
}

type PreviewTileProps = { item: SeasonDownload; checked: boolean }

/** A small copy of one image with its name; the whole tile is the radio that picks it. */
function PreviewTile({ item, checked }: PreviewTileProps) {
  const { boxRef, scale } = useFitScale(item.width, item.height)

  return (
    <div className="group/tile relative flex min-w-0 flex-col items-center gap-1.5">
      <div
        ref={boxRef}
        aria-hidden
        inert
        style={{ aspectRatio: `${item.width} / ${item.height}` }}
        className={cn(
          "relative h-14 max-w-full overflow-hidden rounded-md bg-muted ring-2 ring-offset-2 ring-offset-background sm:h-20",
          "transition-[box-shadow,opacity] duration-200 motion-reduce:transition-none",
          // The unpicked images only dim and keep their colours: greyed out, the real gold card would look like
          // the white New Year card, and the face picker above would seem to do nothing.
          checked ? "ring-primary" : "opacity-55 ring-transparent group-hover/tile:opacity-85"
        )}
      >
        <ScaledCopy item={item} scale={scale} />
      </div>
      <span
        className={cn(
          "max-w-full text-xs",
          checked ? "font-medium text-foreground" : "text-muted-foreground"
        )}
      >
        <span className="truncate">{item.label}</span>
      </span>
      <Radio.Root
        value={item.id}
        aria-label={item.label}
        className="absolute -inset-1 cursor-pointer rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      />
    </div>
  )
}
