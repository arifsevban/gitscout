import { OG_DISPLAY_FONT_FAMILY, OG_FONT_FAMILY } from "@/lib/og-image"

import { OgFlag, ogFlagSrc } from "@/features/scout/components/OgFlag"
import { OgPlayerCard } from "@/features/scout/components/OgPlayerCard"
import { PLAYER_CARD_SIZE } from "@/features/scout/constants/card-size.constants"
import { LANGUAGE_ICONS } from "@/features/scout/constants/language-icons.constants"
import {
  SEASON_SHARE_ACCENT,
  SEASON_SHARE_TIER
} from "@/features/scout/constants/season-share.constants"
import { drawableName } from "@/features/scout/helpers/card-name"
import { playerCountry } from "@/features/scout/helpers/player-country"
import { rarityLabel } from "@/features/scout/helpers/player-text"
import { seasonAddress } from "@/features/scout/helpers/season-share-text"
import type { SummaryFact } from "@/features/scout/helpers/season-story"
import {
  recapTitleLines,
  summaryLabel,
  summaryValue
} from "@/features/scout/helpers/season-summary-text"
import { sparklinePaths } from "@/features/scout/helpers/sparkline"
import { svgDataUri } from "@/features/scout/helpers/svg-data-uri"
import type { ListPlayer } from "@/features/scout/types/player.types"

/**
 * The recap's link preview (1200×630): the story's summary screen laid on its side. The card on the left on
 * the rarity's glow, the summary's lines beside it, the recap's address at the foot. Drawn with Satori: flex
 * layout and inline styles only.
 */

// Embedded at build time: the server function has no `public/` folder to read from once deployed.
const LANGUAGE_SVGS = import.meta.glob<string>("/public/icons/languages/*.svg", {
  query: "?raw",
  import: "default",
  eager: true
})
const LOGO_SVG = Object.values(
  import.meta.glob<string>("/public/logo.svg", { query: "?raw", import: "default", eager: true })
)[0]

/** Width of the column beside the card. */
const COLUMN_WIDTH = 640
/** Width of a half-width summary line. */
const FACT_WIDTH = 268
/** The contributions line's trend: the rest of the full-width line after the number. */
const SPARK_WIDTH = FACT_WIDTH
/** No taller than the count beside it, so this row keeps the same gap as the others. */
const SPARK_HEIGHT = 48
/** Average width of one of the title's characters, in ems, measured on Bricolage Bold. */
const TITLE_CHAR_EM = 0.49

const INK_SOFT = "rgba(255,255,255,0.72)"
const TRACK = "rgba(255,255,255,0.22)"

type OgRecapImageProps = {
  card: ListPlayer
  avatar: string | null
  year: number
  facts: SummaryFact[]
}

export function OgRecapImage({ card, avatar, year, facts }: OgRecapImageProps) {
  const tier = SEASON_SHARE_TIER[card.rarity]
  const name = drawableName(card.name, card.login)
  const title = recapTitle(name, year)
  // The flag under the position, as on the story's card and the README badge.
  const country = playerCountry(card)
  const flag = country ? ogFlagSrc(country) : undefined

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        gap: 64,
        padding: "0 80px 0 96px",
        backgroundColor: "#0a0a0a",
        backgroundImage: [
          `radial-gradient(circle at 256px 315px, ${tier}66, transparent 400px)`,
          `radial-gradient(circle at 1200px 0px, ${tier}33, transparent 520px)`
        ].join(", "),
        color: "#fff",
        fontFamily: OG_FONT_FAMILY
      }}
    >
      {/* The story's dot texture, faint so it never competes with the text. */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          backgroundImage: "radial-gradient(rgba(255,255,255,0.09) 1px, transparent 1.4px)",
          backgroundSize: "16px 16px"
        }}
      />

      <div style={{ display: "flex", filter: "drop-shadow(0 24px 40px rgba(0,0,0,0.7))" }}>
        <OgPlayerCard player={card} avatar={avatar} flag={flag} />
      </div>

      {/* As tall as the card: the heading meets its top edge and the address its bottom edge. */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          width: COLUMN_WIDTH,
          height: PLAYER_CARD_SIZE.height
        }}
      >
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{ display: "flex", fontSize: 22, fontWeight: 700, color: SEASON_SHARE_ACCENT }}
          >
            {rarityLabel(card.rarity)} · {card.ovr}
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 6,
              fontFamily: OG_DISPLAY_FONT_FAMILY,
              flexDirection: "column",
              fontSize: title.size,
              fontWeight: 700,
              lineHeight: 1.02,
              letterSpacing: -1.5
            }}
          >
            {title.lines.map((line) => (
              <div key={line} style={{ display: "flex" }}>
                {line}
              </div>
            ))}
          </div>
        </div>

        {facts.length > 0 ? (
          <div style={{ display: "flex", flexWrap: "wrap", columnGap: 36, rowGap: 20 }}>
            {facts.flatMap((fact) => [
              <div
                key={fact.kind}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  width: FACT_WIDTH,
                  gap: 4
                }}
              >
                <div style={{ display: "flex", fontSize: 16, color: INK_SOFT }}>
                  {summaryLabel(fact)}
                </div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    height: fact.kind === "repos" ? undefined : 30,
                    fontFamily: OG_DISPLAY_FONT_FAMILY,
                    fontSize: 28,
                    fontWeight: 700,
                    lineHeight: 1,
                    letterSpacing: -0.8
                  }}
                >
                  {fact.kind === "languages" ? (
                    <Logos names={fact.names} />
                  ) : fact.kind === "repos" ? (
                    <Repos names={fact.names} />
                  ) : (
                    summaryValue(fact, year)
                  )}
                  {fact.kind === "place" && fact.country ? (
                    <OgFlag country={fact.country} height={24} />
                  ) : null}
                </div>
              </div>,
              // The year's shape beside its count, filling the second column.
              ...(fact.kind === "contributions"
                ? [
                    <div
                      key="trend"
                      style={{ display: "flex", alignItems: "flex-end", width: FACT_WIDTH }}
                    >
                      <Sparkline weeks={fact.weeks} />
                    </div>
                  ]
                : [])
            ])}
          </div>
        ) : null}

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            fontSize: 22,
            fontWeight: 700,
            color: SEASON_SHARE_ACCENT
          }}
        >
          {LOGO_SVG ? <img src={svgDataUri(LOGO_SVG)} width={30} height={30} /> : null}
          {seasonAddress(card.login)}
        </div>
      </div>
    </div>
  )
}

/** The summary's languages as logos, as on the story; a language without one shows its initial. */
function Logos({ names }: { names: string[] }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
      {names.map((name) => {
        const icon = LANGUAGE_ICONS[name]
        const svg = icon ? LANGUAGE_SVGS[`/public/icons/languages/${icon}.svg`] : undefined
        return svg ? (
          <img
            key={name}
            src={svgDataUri(svg)}
            width={32}
            height={32}
            style={{ objectFit: "contain" }}
          />
        ) : (
          <div
            key={name}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 32,
              height: 32,
              borderRadius: 6,
              backgroundColor: TRACK,
              fontFamily: OG_FONT_FAMILY,
              fontSize: 18
            }}
          >
            {name.charAt(0)}
          </div>
        )
      })}
    </div>
  )
}

/** The year's weekly contributions as the leaderboard's trend line. */
function Sparkline({ weeks }: { weeks: readonly number[] }) {
  const paths = sparklinePaths(weeks, { width: SPARK_WIDTH, height: SPARK_HEIGHT })
  if (!paths) return null
  return (
    <svg width={SPARK_WIDTH} height={SPARK_HEIGHT} viewBox={`0 0 ${SPARK_WIDTH} ${SPARK_HEIGHT}`}>
      <path d={paths.area} fill={SEASON_SHARE_ACCENT} fillOpacity={0.2} />
      <path
        d={paths.line}
        fill="none"
        stroke={SEASON_SHARE_ACCENT}
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** The most worked-on repos stacked, most first; the order is the ranking. */
function Repos({ names }: { names: string[] }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 2,
        fontFamily: OG_FONT_FAMILY,
        fontSize: 18,
        letterSpacing: 0,
        lineHeight: 1.15
      }}
    >
      {names.map((name) => (
        <div
          key={name}
          style={{
            display: "block",
            width: FACT_WIDTH,
            overflow: "hidden",
            whiteSpace: "nowrap",
            textOverflow: "ellipsis"
          }}
        >
          {name}
        </div>
      ))}
    </div>
  )
}

const TITLE_MIN = 40
const TITLE_MAX = 52

const fitSize = (text: string) => Math.floor(COLUMN_WIDTH / (TITLE_CHAR_EM * text.length))

/**
 * "Name · year recap" on one line where it fits; otherwise the name and the year on lines of their own,
 * so the separator never opens a line.
 */
function recapTitle(name: string, year: number): { lines: string[]; size: number } {
  const lines = recapTitleLines(name, year)
  const [first = name] = lines
  return { lines, size: Math.max(TITLE_MIN, Math.min(TITLE_MAX, fitSize(first))) }
}
