import { BADGE_SIGNATURE, CODE_BADGE_WIDTHS } from "@/features/scout/constants/badge.constants"
import { STAT_ORDER } from "@/features/scout/constants/scoring.constants"
import { escapeXml } from "@/features/scout/helpers/badge-svg"
import { statShort, titleText } from "@/features/scout/helpers/player-text"
import type { BadgeLocale, CodeBadgeSize } from "@/features/scout/schemas/badge.schema"
import type { ListPlayer } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"

/** Dracula, the editor theme the badge is drawn in. */
const THEME = {
  bg: "#282a36",
  bar: "#21222c",
  line: "#44475a",
  comment: "#6272a4",
  fg: "#f8f8f2",
  cyan: "#8be9fd",
  green: "#50fa7b",
  pink: "#ff79c6",
  purple: "#bd93f9",
  yellow: "#f1fa8c",
  red: "#ff5555",
  orange: "#ffb86c"
} as const

const TIER_NAMES = {
  icon: m.badge_tier_icon,
  gold: m.badge_tier_gold,
  silver: m.badge_tier_silver,
  bronze: m.badge_tier_bronze
} as const

/** Drawing size before scaling; `CODE_BADGE_WIDTHS` sets the on-screen width. */
const WIDTH = 360
const TAB_HEIGHT = 30
const STATUS_HEIGHT = 22
const PAD_TOP = 12
const PAD_BOTTOM = 10
const LINE_HEIGHT = 18
const FONT_SIZE = 12
const GUTTER_X = 28
const CODE_X = 40
/**
 * Characters that fit on a line. Web fonts can't load inside `<img>`, so the width is counted at about 0.6 em per
 * character, with a little room left for fallback fonts that run wider.
 */
const LINE_CHARS = Math.floor((WIDTH - CODE_X - 14) / (FONT_SIZE * 0.6))

type Token = readonly [text: string, color: string]
type Line = { tokens: Token[]; current?: boolean }

const plain = (text: string): Token => [text, THEME.fg]
const key = (text: string): Token => [text, THEME.green]
const num = (value: number): Token => [String(value), THEME.purple]
const comment = (text: string): Token => [text, THEME.comment]

/** Shortens `text` to `max` characters with an ellipsis; SVG text can't clip itself. */
function fit(text: string, max: number): string {
  const chars = Array.from(text)
  return chars.length > max ? `${chars.slice(0, Math.max(0, max - 1)).join("")}…` : text
}

/** A quoted string value and its trailing comma, keeping the whole line inside `LINE_CHARS`. */
function str(text: string, used: number): Token[] {
  return [[`"${fit(text, LINE_CHARS - used - 3)}"`, THEME.yellow], plain(",")]
}

type CodeBadgePlayer = Pick<
  ListPlayer,
  "login" | "name" | "position" | "ovr" | "rarity" | "stats" | "title"
>

function playerLines(player: CodeBadgePlayer, locale: BadgeLocale): Line[] {
  const options = { locale }
  // Stat names become keys, so they are lowercase in the badge's own language.
  const stat = (index: number): Token[] => {
    const statKey = STAT_ORDER[index]
    if (!statKey) return []
    return [
      key(statShort(statKey, locale).toLocaleLowerCase(locale)),
      plain(": "),
      num(player.stats[statKey].value),
      plain(index % 3 === 2 ? "," : ", ")
    ]
  }
  return [
    { tokens: [["const ", THEME.pink], plain("dev = {")] },
    { tokens: [plain("  "), key("name"), plain(": "), ...str(player.name, 9)] },
    { tokens: [plain("  "), key("login"), plain(": "), ...str(player.login, 10)] },
    { tokens: [plain("  "), key("role"), plain(": "), ...str(player.position, 9)] },
    {
      tokens: [
        plain("  "),
        key("ovr"),
        plain(": "),
        num(player.ovr),
        plain(", "),
        comment(`// ${TIER_NAMES[player.rarity]({}, options)}`)
      ],
      current: true
    },
    { tokens: [plain("  "), key("stats"), plain(": {")] },
    { tokens: [plain("    "), ...stat(0), ...stat(1), ...stat(2)] },
    { tokens: [plain("    "), ...stat(3), ...stat(4), ...stat(5)] },
    { tokens: [plain("  },")] },
    { tokens: [plain("}")] },
    { tokens: [comment(`// ${fit(titleText(player.title, locale), LINE_CHARS - 3)}`)] }
  ]
}

function unrankedLines(locale: BadgeLocale): Line[] {
  return [
    { tokens: [["const ", THEME.pink], plain("dev = "), ["null", THEME.purple]] },
    { tokens: [comment(`// ${m.badge_not_ranked({}, { locale })}`)], current: true }
  ]
}

function renderCodeSvg({
  lines,
  file,
  title,
  size
}: {
  lines: Line[]
  file: string
  title: string
  size: CodeBadgeSize
}): string {
  const height = TAB_HEIGHT + PAD_TOP + lines.length * LINE_HEIGHT + PAD_BOTTOM + STATUS_HEIGHT
  const width = CODE_BADGE_WIDTHS[size]
  const shownHeight = Math.round((height * width) / WIDTH)
  const safeTitle = escapeXml(title)
  const statusY = height - STATUS_HEIGHT

  const body = lines
    .map((line, index) => {
      const top = TAB_HEIGHT + PAD_TOP + index * LINE_HEIGHT
      const baseline = top + LINE_HEIGHT / 2 + FONT_SIZE * 0.35
      const spans = line.tokens
        .map(([text, color]) => `<tspan fill="${color}">${escapeXml(text)}</tspan>`)
        .join("")
      const highlight = line.current
        ? `<rect y="${top}" width="${WIDTH}" height="${LINE_HEIGHT}" fill="${THEME.line}" fill-opacity="0.55"/>`
        : ""
      return `${highlight}<text x="${GUTTER_X}" y="${baseline}" text-anchor="end" fill="${line.current ? THEME.fg : THEME.comment}">${index + 1}</text><text x="${CODE_X}" y="${baseline}" xml:space="preserve" style="white-space:pre">${spans}</text>`
    })
    .join("")

  const dots = [THEME.red, THEME.yellow, THEME.green]
    .map(
      (color, index) =>
        `<circle cx="${14 + index * 14}" cy="${TAB_HEIGHT / 2}" r="4.5" fill="${color}"/>`
    )
    .join("")

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${shownHeight}" viewBox="0 0 ${WIDTH} ${height}" role="img" aria-label="${safeTitle}"><title>${safeTitle}</title><clipPath id="r"><rect width="${WIDTH}" height="${height}" rx="8"/></clipPath><g clip-path="url(#r)"><rect width="${WIDTH}" height="${height}" fill="${THEME.bg}"/><rect width="${WIDTH}" height="${TAB_HEIGHT}" fill="${THEME.bar}"/>${dots}<rect x="58" y="4" width="${WIDTH - 58}" height="${TAB_HEIGHT - 4}" fill="${THEME.bg}"/><rect x="58" y="4" width="${WIDTH - 58}" height="2" fill="${THEME.pink}"/><g font-family="'JetBrains Mono',ui-monospace,SFMono-Regular,Menlo,Consolas,monospace" font-size="${FONT_SIZE}"><text x="70" y="${TAB_HEIGHT / 2 + 6}" font-size="11"><tspan fill="${THEME.cyan}" font-weight="700">TS</tspan><tspan fill="${THEME.fg}" dx="7">${escapeXml(file)}</tspan></text>${body}<rect y="${statusY}" width="${WIDTH}" height="${STATUS_HEIGHT}" fill="${THEME.purple}"/><text x="12" y="${statusY + 15}" font-size="11" font-weight="700" fill="${THEME.bar}">main</text><text x="${WIDTH - 12}" y="${statusY + 15}" font-size="11" text-anchor="end" fill="${THEME.bar}">TypeScript · ${BADGE_SIGNATURE}</text></g></g><rect x="0.5" y="0.5" width="${WIDTH - 1}" height="${height - 1}" rx="7.5" fill="none" stroke="#ffffff" stroke-opacity="0.14"/></svg>`
}

type CodeBadgeOptions = { size?: CodeBadgeSize; locale?: BadgeLocale }

/**
 * The code README badge: the player as a snippet in a Dracula-themed editor. Text only, with no photo or web
 * font, so the server draws it without rendering an image and the profile page previews the same SVG.
 */
export function codeBadgeSvg(
  player: CodeBadgePlayer,
  { size = "medium", locale = "en" }: CodeBadgeOptions = {}
): string {
  const options = { locale }
  return renderCodeSvg({
    lines: playerLines(player, locale),
    file: `${fit(player.login, 30)}.ts`,
    title: `${m.badge_label({}, options)}: ${m.badge_value({ ovr: player.ovr, tier: TIER_NAMES[player.rarity]({}, options) }, options)}`,
    size
  })
}

/** The code badge of a user with no card or an invalid username. */
export function unrankedCodeBadgeSvg({
  size = "medium",
  locale = "en"
}: CodeBadgeOptions = {}): string {
  const options = { locale }
  return renderCodeSvg({
    lines: unrankedLines(locale),
    file: "dev.ts",
    title: `${m.badge_label({}, options)}: ${m.badge_not_ranked({}, options)}`,
    size
  })
}
