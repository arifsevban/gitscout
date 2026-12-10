import { DECOMPOSE, FONT_3X5 } from "@/features/scout/constants/bitmap-font.constants"
import type { Accent, BitmapFont } from "@/features/scout/constants/bitmap-font.constants"

type BitmapTextProps = {
  text: string
  scale: number
  color: string
  /** Case rules for uppercasing: Turkish keeps i → İ. */
  locale: string
  font?: BitmapFont
  /** Keep room for accents even when the text has none, so rows line up. */
  reserve?: boolean
}

type Glyph = [string, Accent?, Accent?]

/** Letters the font can draw; anything else (another script, an emoji) can't be shown as blocks. */
function toGlyphs(text: string, font: BitmapFont, locale: string): Glyph[] | null {
  const glyphs: Glyph[] = []
  for (const char of text.toLocaleUpperCase(locale)) {
    const parts = DECOMPOSE[char]
    if (parts) {
      glyphs.push(parts)
      continue
    }
    const base = char.normalize("NFD").replace(/[̀-ͯ]/g, "")
    if (!font.glyphs[base]) return null
    glyphs.push([base])
  }
  return glyphs
}

/**
 * Text drawn as square blocks, like an old game screen, as one crisp SVG. Text the font can't draw falls back to
 * plain bold monospace in the same color and height, so no name is ever left blank.
 */
export function BitmapText({
  text,
  scale,
  color,
  locale,
  font = FONT_3X5,
  reserve
}: BitmapTextProps) {
  const glyphRows = font.glyphs[" "]?.length ?? 0
  const chars = toGlyphs(text, font, locale)
  if (!chars) {
    return (
      <span
        className="block truncate font-mono leading-none font-bold"
        style={{ color, fontSize: glyphRows * scale }}
      >
        {text}
      </span>
    )
  }
  const topRows = font.top.dot.length
  const hasTop = reserve || chars.some((parts) => parts[1] && parts[1] !== "cedilla")
  const hasBottom = reserve || chars.some((parts) => parts[2])
  const offset = hasTop ? topRows : 0
  const rows = offset + glyphRows + (hasBottom ? font.bottom.length : 0)
  const advance = font.width + 1
  const width = Math.max(1, chars.length * advance - 1)
  const cells: { x: number; y: number }[] = []
  chars.forEach(([base, top, bottom], charIndex) => {
    const layers: { rows: string[]; y: number }[] = [{ rows: font.glyphs[base] ?? [], y: offset }]
    if (top && top !== "cedilla") layers.push({ rows: font.top[top], y: 0 })
    if (bottom) layers.push({ rows: font.bottom, y: offset + glyphRows })
    for (const layer of layers) {
      layer.rows.forEach((row, rowIndex) => {
        Array.from(row).forEach((bit, column) => {
          if (bit === "#") cells.push({ x: charIndex * advance + column, y: layer.y + rowIndex })
        })
      })
    }
  })
  return (
    <svg
      role="img"
      aria-label={text}
      width={width * scale}
      height={rows * scale}
      viewBox={`0 0 ${width} ${rows}`}
      shapeRendering="crispEdges"
      className="block shrink-0"
    >
      {cells.map((cell) => (
        <rect key={`${cell.x}-${cell.y}`} x={cell.x} y={cell.y} width={1} height={1} fill={color} />
      ))}
    </svg>
  )
}
