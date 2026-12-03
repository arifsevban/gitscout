import { OG_DISPLAY_FONT_FAMILY, OG_FONT_FAMILY } from "@/lib/og-image"

import { OgPlayerCard } from "@/features/scout/components/OgPlayerCard"
import { OgFlag } from "@/features/scout/components/OgTopImage"
import { LANGUAGE_ICONS } from "@/features/scout/constants/language-icons.constants"
import {
  SEASON_SHARE_ACCENT,
  SEASON_SHARE_TIER
} from "@/features/scout/constants/season-share.constants"
import { drawableName } from "@/features/scout/helpers/card-name"
import { rarityLabel } from "@/features/scout/helpers/player-text"
import { seasonAddress } from "@/features/scout/helpers/season-share-text"
import type { SummaryFact } from "@/features/scout/helpers/season-story"
import { summaryLabel, summaryValue } from "@/features/scout/helpers/season-summary-text"
import type { ListPlayer } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"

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

const svgSrc = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`

/** Width of the column beside the card. */
const COLUMN_WIDTH = 640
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
  const title = m.season_story_summary_other({
    name: drawableName(card.name, card.login),
    year
  })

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
        <OgPlayerCard player={card} avatar={avatar} />
      </div>

      <div style={{ display: "flex", flexDirection: "column", width: COLUMN_WIDTH }}>
        <div style={{ display: "flex", fontSize: 22, fontWeight: 700, color: SEASON_SHARE_ACCENT }}>
          {rarityLabel(card.rarity)} · {card.ovr}
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 10,
            fontFamily: OG_DISPLAY_FONT_FAMILY,
            fontSize: titleSize(title),
            fontWeight: 700,
            lineHeight: 1.02,
            letterSpacing: -1.5
          }}
        >
          {title}
        </div>

        {facts.length > 0 ? (
          <div style={{ display: "flex", flexWrap: "wrap", columnGap: 36, marginTop: 30 }}>
            {facts.map((fact) => (
              <div
                key={fact.kind}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  width: 268,
                  gap: 6,
                  padding: "12px 0 14px",
                  borderTop: `1px solid ${TRACK}`
                }}
              >
                <div style={{ display: "flex", fontSize: 17, color: INK_SOFT }}>
                  {summaryLabel(fact)}
                </div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    height: 36,
                    fontFamily: OG_DISPLAY_FONT_FAMILY,
                    fontSize: 34,
                    fontWeight: 700,
                    lineHeight: 1,
                    letterSpacing: -0.8
                  }}
                >
                  {fact.kind === "languages" ? (
                    <Logos names={fact.names} />
                  ) : (
                    summaryValue(fact, year)
                  )}
                  {fact.kind === "place" && fact.country ? (
                    <OgFlag country={fact.country} height={24} />
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        ) : null}

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            marginTop: 26,
            fontSize: 22,
            fontWeight: 700,
            color: SEASON_SHARE_ACCENT
          }}
        >
          {LOGO_SVG ? <img src={svgSrc(LOGO_SVG)} width={30} height={30} /> : null}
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
            src={svgSrc(svg)}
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

/** The title on one line where it fits; a long name goes down to two lines rather than tiny type. */
function titleSize(title: string): number {
  return Math.max(40, Math.min(60, Math.floor(COLUMN_WIDTH / (TITLE_CHAR_EM * title.length))))
}
