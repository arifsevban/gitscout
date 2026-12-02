import { useEffect, useRef, useState } from "react"
import type { ComponentType, ReactNode, Ref } from "react"

import { Download } from "lucide-react"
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
  icon: ComponentType<{ "aria-hidden"?: boolean; className?: string }>
  /** The image's own size in CSS pixels; the preview scales it down to fit. */
  width: number
  height: number
  preview: ReactNode
  onSelect: () => Promise<void>
  busy: boolean
}

/** The card face shown on the share images: null is the real card. */
export type SeasonFaces = {
  value: CardOccasion | null
  options: readonly CardOccasion[]
  onChange: (face: CardOccasion | null) => void
}

type SeasonDownloadDialogProps = {
  downloads: SeasonDownload[]
  faces: SeasonFaces
  triggerRef?: Ref<HTMLButtonElement>
}

const REAL_FACE = "real"

/** A button that opens the season's images side by side, to pick one and download it. */
export function SeasonDownloadDialog({ downloads, faces, triggerRef }: SeasonDownloadDialogProps) {
  const [selected, setSelected] = useState(downloads[0]?.id ?? "")
  const choice = downloads.find((item) => item.id === selected) ?? downloads[0]
  const busy = downloads.some((item) => item.busy)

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
            const picked = faces.options.find((face) => face === value)
            faces.onChange(picked ?? null)
          }}
        >
          <TabsList aria-label={m.season_download_face()}>
            <TabsTrigger value={REAL_FACE}>{m.occasion_real()}</TabsTrigger>
            {faces.options.map((face) => (
              <TabsTrigger key={face} value={face}>
                {CARD_OCCASIONS[face].chip()}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        <RadioGroup
          value={selected}
          onValueChange={(value) => setSelected(String(value))}
          aria-label={m.season_download_title()}
          // Phones: the wide image on its own row, the tall ones under it. Wider screens: one row, each
          // column as wide as its image is at a shared height.
          className="grid grid-cols-[2fr_1.6875fr_3fr] gap-3 sm:grid-cols-[2fr_1.6875fr_3fr_5.714fr] sm:items-end"
        >
          {downloads.map((item) => (
            <PreviewTile
              key={item.id}
              item={item}
              checked={item.id === selected}
              className={
                item.width > item.height
                  ? "order-first col-span-3 sm:order-none sm:col-span-1"
                  : undefined
              }
            />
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

type PreviewTileProps = { item: SeasonDownload; checked: boolean; className?: string }

/** A scaled-down copy of one image; the whole tile is the radio that picks it. */
function PreviewTile({ item, checked, className }: PreviewTileProps) {
  const boxRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0)

  useEffect(() => {
    const box = boxRef.current
    if (!box) return
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setScale(entry.contentRect.width / item.width)
    })
    observer.observe(box)
    return () => observer.disconnect()
  }, [item.width])

  return (
    <div className={cn("group/tile relative flex min-w-0 flex-col gap-2", className)}>
      <div
        ref={boxRef}
        aria-hidden
        inert
        style={{ aspectRatio: `${item.width} / ${item.height}` }}
        className={cn(
          "relative w-full overflow-hidden rounded-md bg-muted ring-2 ring-offset-2 ring-offset-background",
          "transition-[box-shadow,opacity] duration-200 motion-reduce:transition-none",
          // The unpicked images only dim and keep their colours: greyed out, the real gold card would look like
          // the white New Year card, and the face picker above would seem to do nothing.
          checked ? "ring-primary" : "opacity-55 ring-transparent group-hover/tile:opacity-85"
        )}
      >
        <div
          className="absolute top-0 left-0 origin-top-left"
          style={{
            width: item.width,
            height: item.height,
            transform: `scale(${scale})`,
            visibility: scale ? "visible" : "hidden"
          }}
        >
          {item.preview}
        </div>
      </div>
      <span
        className={cn(
          "flex items-center gap-1.5 text-xs",
          checked ? "font-medium text-foreground" : "text-muted-foreground"
        )}
      >
        <item.icon aria-hidden className="size-3.5 shrink-0" />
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
