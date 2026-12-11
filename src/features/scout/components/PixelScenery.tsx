import { PIXEL_DUSK } from "@/features/scout/constants/pixel-card.constants"

/** The scene is drawn on a coarse grid; each unit is this many px on the card. */
const UNIT = 4
const W = 76
const H = 116
/** Where the far hills meet the sky, in units from the top. */
const HORIZON = 54

/** A small deterministic random stream, so a player's scene is the same on every visit. */
function random(seed: number) {
  let state = seed || 1
  return () => {
    state = Math.imul(state ^ (state >>> 15), 2246822519) >>> 0
    state = Math.imul(state ^ (state >>> 13), 3266489917) >>> 0
    state ^= state >>> 16
    return (state >>> 0) / 4294967296
  }
}

/** A hill line in steps of two units, rising to a peak at each centre. */
function ridge(next: () => number, base: number, height: number, centres: number[]): number[] {
  const tops: number[] = []
  for (let x = 0; x < W; x += 2) {
    const lift = Math.max(
      ...centres.map((centre) => height - Math.abs(x - centre) * (0.7 + next() * 0.25))
    )
    tops.push(Math.round(base - Math.max(0, lift)))
  }
  return tops
}

/** A cloud as rows of blocks: a wide base and a narrower, offset top. */
function cloud(x: number, y: number, width: number): { x: number; y: number; w: number }[] {
  return [
    { x: x + 2, y, w: Math.max(2, width - 6) },
    { x, y: y + 1, w: width },
    { x: x + 1, y: y + 2, w: width - 2 }
  ]
}

type PixelSceneryProps = { sky: string; seed: number }

/**
 * An evening landscape in big pixels behind the card: banded dusk sky, a few clouds and two ranges of hills,
 * different for each player. Decorative; it sits under everything else on the card.
 */
export function PixelScenery({ sky, seed }: PixelSceneryProps) {
  const next = random(seed)
  // Peaks sit at the sides, where the portrait and the boxes leave the scene in view.
  const far = ridge(next, HORIZON, 24, [5 + next() * 6, 71 - next() * 6])
  const near = ridge(next, HORIZON + 10, 14, [next() * 8, 76 - next() * 8, 38])
  const clouds = [
    ...cloud(2 + Math.floor(next() * 4), 26 + Math.floor(next() * 6), 10),
    ...cloud(60 + Math.floor(next() * 4), 20 + Math.floor(next() * 8), 12),
    ...cloud(3 + Math.floor(next() * 6), 38 + Math.floor(next() * 4), 8),
    ...cloud(63 + Math.floor(next() * 4), 34 + Math.floor(next() * 4), 9)
  ]
  const stars = Array.from({ length: 12 }, () => ({
    x: next() < 0.5 ? 1 + Math.floor(next() * 13) : 62 + Math.floor(next() * 13),
    y: 18 + Math.floor(next() * 26),
    big: next() < 0.25
  }))
  const bands = PIXEL_DUSK.bands
  const bandHeight = Math.ceil(HORIZON / bands.length)

  return (
    <svg
      aria-hidden
      className="absolute inset-0 size-full"
      viewBox={`0 0 ${W} ${H}`}
      width={W * UNIT}
      height={H * UNIT}
      preserveAspectRatio="none"
      shapeRendering="crispEdges"
    >
      <rect width={W} height={H} fill={sky} />
      {/* The sky warms toward the horizon in flat bands, the way old games drew dusk. */}
      {bands.map((share, index) => (
        <rect
          key={share}
          y={index * bandHeight + 8}
          width={W}
          height={H}
          style={{ fill: `color-mix(in srgb, ${PIXEL_DUSK.glow} ${share}%, ${sky})` }}
        />
      ))}
      {stars.map((star, index) =>
        star.big ? (
          <g key={index} fill={PIXEL_DUSK.star}>
            <rect x={star.x} y={star.y - 1} width={0.5} height={2} />
            <rect x={star.x - 0.75} y={star.y - 0.25} width={2} height={0.5} />
          </g>
        ) : (
          <rect key={index} x={star.x} y={star.y} width={0.5} height={0.5} fill={PIXEL_DUSK.star} />
        )
      )}
      {clouds.map((block, index) => (
        <rect
          key={index}
          x={block.x}
          y={block.y}
          width={block.w}
          height={1}
          style={{ fill: `color-mix(in srgb, ${PIXEL_DUSK.cloud} 85%, ${sky})` }}
        />
      ))}
      {far.map((top, index) => (
        <rect
          key={`f${index}`}
          x={index * 2}
          y={top}
          width={2}
          height={H - top}
          style={{ fill: `color-mix(in srgb, ${PIXEL_DUSK.hillFar} 55%, ${sky})` }}
        />
      ))}
      {near.map((top, index) => (
        <rect
          key={`n${index}`}
          x={index * 2}
          y={top}
          width={2}
          height={H - top}
          style={{ fill: `color-mix(in srgb, ${PIXEL_DUSK.hillNear} 80%, ${sky})` }}
        />
      ))}
    </svg>
  )
}
