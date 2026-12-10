import type { CSSProperties, ReactNode, Ref } from "react"

import { cn } from "cn"

import {
  BRICK_COLORS,
  BRICK_GRID,
  BRICK_PALETTE,
  MAX_BRICK_STUDS,
  MOSAIC_CELL,
  STUD,
  STUD_H,
  STUD_W
} from "@/features/scout/constants/brick-card.constants"
import { STAT_ORDER } from "@/features/scout/constants/scoring.constants"
import { flatten } from "@/features/scout/helpers/avatar-cells"
import { rarityLabel, statShort, titleText } from "@/features/scout/helpers/player-text"
import { useAvatarCells } from "@/features/scout/hooks/use-avatar-cells"
import type { ListPlayer } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

const C = BRICK_COLORS

/** Bold uppercase print, the way bricks are printed. */
const PRINT = "font-black uppercase"

const STAT_BRICKS = [C.red, C.blue, C.yellow, C.green, C.red, C.blue] as const

/** Flat brick face: a darker band at the bottom gives it depth without a gradient. */
function brickFace(color: string, band: number): CSSProperties {
  return {
    backgroundColor: color,
    boxShadow: `inset 0 -${band}px 0 rgb(0 0 0 / 0.14)`,
    borderRadius: 3
  }
}

/** The studs on a brick's top edge; they poke above the brick so the row above can cover them. */
function Studs({ count, color, cell = STUD }: { count: number; color: string; cell?: number }) {
  const width = Math.round((cell * STUD_W) / STUD)
  const height = Math.round((cell * STUD_H) / STUD)
  return (
    <div className="absolute inset-x-0 flex" style={{ top: -height }}>
      {Array.from({ length: count }, (_, index) => (
        <span key={index} className="flex justify-center" style={{ width: cell }}>
          <span
            style={{
              width,
              height: height + 1,
              backgroundColor: color,
              backgroundImage: "linear-gradient(rgb(255 255 255 / 0.18), rgb(255 255 255 / 0.18))",
              borderRadius: "2px 2px 0 0"
            }}
          />
        </span>
      ))}
    </div>
  )
}

type BrickProps = {
  color: string
  studs: number
  height: number
  className?: string
  style?: CSSProperties
  children?: ReactNode
}

function Brick({ color, studs, height, className, style, children }: BrickProps) {
  return (
    <div className={cn("absolute", className)} style={{ width: studs * STUD, height, ...style }}>
      <Studs count={studs} color={color} />
      <div
        className="relative flex size-full flex-col items-center justify-center"
        style={brickFace(color, Math.round(height / 6))}
      >
        {children}
      </div>
    </div>
  )
}

type BrickRun = { x: number; length: number; color: string }

/** Same-colored neighbours in a row join into one longer brick, the way a builder would. */
function brickRows(colors: (string | null)[], size: number) {
  const rows: { y: number; runs: BrickRun[] }[] = []
  for (let y = 0; y < size; y++) {
    const runs: BrickRun[] = []
    for (let x = 0; x < size; x++) {
      const color = colors[y * size + x]
      if (!color) continue
      const last = runs.at(-1)
      if (
        last &&
        last.color === color &&
        last.x + last.length === x &&
        last.length < MAX_BRICK_STUDS
      ) {
        last.length++
      } else {
        runs.push({ x, length: 1, color })
      }
    }
    rows.push({ y, runs })
  }
  return rows
}

type BrickCardProps = { player: ListPlayer; ref?: Ref<HTMLElement> }

/**
 * The player built from toy bricks: the photo as a brick mosaic standing on the name brick, stats on small
 * bricks, all on a green baseplate. Drawn only in the browser and only on the profile; previews and badges keep
 * the real card.
 */
export function BrickCard({ player, ref }: BrickCardProps) {
  const locale = getLocale()
  const avatar = useAvatarCells(player.avatarUrl, BRICK_GRID)
  const colors = flatten(avatar, BRICK_PALETTE, 7)
  // Lower rows first, so each row above covers the studs underneath it.
  const rows = brickRows(colors, BRICK_GRID).reverse()
  const title = titleText(player.title)

  return (
    <figure
      ref={ref}
      data-rarity={player.rarity}
      className="relative h-120 w-80 shrink-0 overflow-hidden rounded-[18px] max-[351px]:[zoom:0.9]"
      style={{ background: C.sky, boxShadow: `inset 0 0 0 6px ${C.yellow}` }}
    >
      <figcaption className="sr-only">
        {m.card_caption({
          name: player.name,
          ovr: player.ovr,
          position: player.position,
          title
        })}
      </figcaption>
      <div aria-hidden>
        <Brick color={C.yellow} studs={4} height={56} className="top-5 left-5">
          <span
            className={cn("text-4xl leading-none tabular-nums", PRINT)}
            style={{ color: C.yellowInk }}
          >
            {player.ovr}
          </span>
          <span
            lang="en"
            className={cn("text-[10px] tracking-widest opacity-80", PRINT)}
            style={{ color: C.yellowInk }}
          >
            {player.position}
          </span>
        </Brick>
        <Brick color={C.red} studs={4} height={26} className="top-5 right-5">
          <span lang={locale} className={cn("text-xs tracking-wider text-white", PRINT)}>
            {rarityLabel(player.rarity)}
          </span>
        </Brick>

        <div
          className="absolute top-21.5 left-10"
          style={{ width: BRICK_GRID * MOSAIC_CELL, height: BRICK_GRID * MOSAIC_CELL }}
        >
          {rows.map((row) =>
            row.runs.map((run) => (
              <div
                key={`${row.y}-${run.x}`}
                className="absolute"
                style={{
                  left: run.x * MOSAIC_CELL,
                  top: row.y * MOSAIC_CELL,
                  width: run.length * MOSAIC_CELL,
                  height: MOSAIC_CELL
                }}
              >
                <Studs count={run.length} color={run.color} cell={MOSAIC_CELL} />
                <div className="relative size-full" style={brickFace(run.color, 3)} />
              </div>
            ))
          )}
        </div>

        {/* The figure stands on the name brick. */}
        <Brick color={C.white} studs={14} height={40} className="top-82.5 left-5">
          <span
            lang={/[çğıöşüÇĞİÖŞÜ]/.test(player.name) ? "tr" : "en"}
            className={cn("max-w-full truncate px-3 text-base leading-tight", PRINT)}
            style={{ color: C.darkInk }}
          >
            {player.name}
          </span>
          <span
            className="max-w-full truncate px-3 font-mono text-[10px] font-semibold opacity-70"
            style={{ color: C.darkInk }}
          >
            @{player.login}
          </span>
        </Brick>

        {STAT_ORDER.map((key, index) => {
          const color = STAT_BRICKS[index] ?? C.red
          const ink = color === C.yellow ? C.yellowInk : "#ffffff"
          return (
            <Brick
              key={key}
              color={color}
              studs={2}
              height={38}
              className="top-96"
              style={{ left: 20 + index * 48 }}
            >
              <span
                lang={locale}
                className={cn("text-[9px] leading-none", PRINT)}
                style={{ color: ink }}
              >
                {statShort(key)}
              </span>
              <span
                className={cn("text-base leading-none tabular-nums", PRINT)}
                style={{ color: ink }}
              >
                {player.stats[key].value}
              </span>
            </Brick>
          )
        })}

        {/* Baseplate */}
        <Brick color={C.green} studs={14} height={34} className="top-108.5 left-5">
          <div className="flex w-full items-center justify-between gap-2 px-3 text-[10px] font-bold text-white">
            <span lang={locale} className="truncate uppercase">
              {title}
            </span>
            <span className="shrink-0">gitscout.io</span>
          </div>
        </Brick>
      </div>
    </figure>
  )
}
