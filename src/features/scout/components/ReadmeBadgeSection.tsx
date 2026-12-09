import { useState } from "react"

import { Bot, Code } from "lucide-react"
import { cn } from "cn"
import { toast } from "sonner"

import { siteConfig } from "@/config/site.config"

import { trackEvent } from "@/lib/analytics"
import { reportAndToast } from "@/lib/report-error"

import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { BadgeCardPreview } from "@/features/scout/components/BadgeCardPreview"
import { CopyStateIcon } from "@/features/scout/components/CopyStateIcon"
import { GithubProfileMock } from "@/features/scout/components/GithubProfileMock"
import { BADGE_CARD_SIZES, BADGE_SIZES } from "@/features/scout/constants/badge.constants"
import { playerBadgeSize, playerBadgeSvg, svgDataUri } from "@/features/scout/helpers/player-badge"
import { readmeBadgeParts, readmeBadgeSnippet } from "@/features/scout/helpers/readme-badge"
import { badgeLocaleSchema, badgeSizeSchema } from "@/features/scout/schemas/badge.schema"
import type { BadgeLocale, BadgeSize } from "@/features/scout/schemas/badge.schema"
import type { ListPlayer } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"
import { locales } from "@/paraglide/runtime.js"

type ReadmeBadgeContentProps = { player: ListPlayer }

type ReadmeBadgeSectionProps = ReadmeBadgeContentProps & {
  /** Anchor for links that scroll to the section, such as the profile page's Share menu. */
  id?: string
  className?: string
  /** `lg` matches the full-width sections at the bottom of the profile page; `sm` fits the settings column. */
  size?: "sm" | "lg"
}

const SIZE_LABELS = {
  mini: m.readme_size_mini,
  medium: m.readme_size_medium,
  full: m.readme_size_full
} as const satisfies Record<BadgeSize, () => string>

/** Tam kart önizlemesinin genişliği: README'deki 320 px, iki sütunlu düzende önizleme sütununa sığmaz. */
const FULL_PREVIEW_WIDTH = 240

/** Room for the tallest badge, the full card, so switching sizes doesn't move the page. */
const PREVIEW_HEIGHT = Math.round(
  (BADGE_CARD_SIZES.full.height * FULL_PREVIEW_WIDTH) / BADGE_CARD_SIZES.full.width
)

/** Kopyalandı işaretinin ekranda kalma süresi. */
const COPIED_MS = 2000

/**
 * Profil README'sine rozet eklemek için iki yol: AI ajanına verilecek komut ya da hazır Markdown.
 * Üç boy var: mini şerit, orta ve tam kart. Hepsinin önizlemesi sunucuyu beklemeden yerelde çizilir.
 */
export function ReadmeBadgeSection({
  player,
  id,
  className,
  size = "sm"
}: ReadmeBadgeSectionProps) {
  return (
    <section
      id={id}
      aria-labelledby="readme-heading"
      className={cn("surface flex flex-col gap-4 p-4", className)}
    >
      <div className="flex flex-col gap-1">
        <h2
          id="readme-heading"
          className={size === "lg" ? "text-lg font-semibold" : "text-sm font-medium"}
        >
          {m.readme_badge()}
        </h2>
        <p
          className={cn(
            "text-balance text-muted-foreground",
            size === "lg" ? "text-sm" : "text-xs"
          )}
        >
          {m.readme_badge_hint()}
        </p>
      </div>
      <ReadmeBadgeContent player={player} />
    </section>
  )
}

/** Başlıksız gövde: oyuncu sayfasındaki Paylaş menüsünün penceresi kendi başlığını kullanır. */
export function ReadmeBadgeContent({ player }: ReadmeBadgeContentProps) {
  const { login } = player
  const [size, setSize] = useState<BadgeSize>("medium")
  // Rozet dili sayfa dilinden bağımsız: README'yi okuyanlar için İngilizce varsayılan.
  const [locale, setLocale] = useState<BadgeLocale>("en")
  const snippet = readmeBadgeSnippet(siteConfig.url, login, size, locale)
  const parts = readmeBadgeParts(siteConfig.url, login, size, locale)
  const isCard = parts.width !== null
  const previewWidth = size === "full" ? FULL_PREVIEW_WIDTH : BADGE_CARD_SIZES.medium.width
  const [copied, setCopied] = useState(false)

  const copy = (via: "prompt" | "markdown") => {
    trackEvent({ name: "readme_badge_copied", login, via, size, locale })
    const url = `${siteConfig.url}/llms.txt`
    const prompt =
      size === "mini"
        ? m.readme_prompt({ url, username: login })
        : m.readme_prompt_card({ url, username: login, size })
    const text =
      via === "prompt"
        ? locale === "en"
          ? prompt
          : `${prompt} ${m.readme_prompt_lang({ lang: locale })}`
        : snippet
    navigator.clipboard
      .writeText(text)
      .then(() => {
        if (via === "markdown") {
          setCopied(true)
          setTimeout(() => setCopied(false), COPIED_MS)
        }
        toast.success(
          via === "prompt"
            ? m.readme_prompt_copied()
            : isCard
              ? m.readme_html_copied()
              : m.readme_markdown_copied()
        )
      })
      .catch((error: unknown) =>
        reportAndToast(error, m.readme_copy_failed(), "Could not copy the README badge")
      )
  }

  const copyLabel = isCard ? m.readme_copy_html() : m.readme_copy_markdown()

  return (
    // Genişlik ekranı değil kapsayıcıyı izler: aynı gövde hem dar ayarlar sütununda hem pencerede.
    <div className="@container flex flex-col gap-4">
      {/* Dar alanda dil seçimi alt satıra iner: üç boy sekmesi tek başına satırı doldurur. */}
      <div className="flex flex-col gap-2 @sm:flex-row">
        <Tabs
          value={size}
          onValueChange={(value) => {
            const parsed = badgeSizeSchema.safeParse(value)
            if (parsed.success) setSize(parsed.data)
          }}
          className="min-w-0 flex-1"
        >
          <TabsList aria-label={m.readme_size_label()} className="w-full">
            {BADGE_SIZES.map((item) => (
              <TabsTrigger key={item} value={item}>
                {SIZE_LABELS[item]()}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <Tabs
          value={locale}
          onValueChange={(value) => {
            const parsed = badgeLocaleSchema.safeParse(value)
            if (parsed.success) setLocale(parsed.data)
          }}
        >
          <TabsList aria-label={m.readme_lang_label()}>
            {locales.map((item) => (
              <TabsTrigger key={item} value={item} lang={item} className="px-2.5 font-mono text-xs">
                {item.toLocaleUpperCase("en")}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      {/* Geniş alanda önizleme solda, kod sağda: tam kart pencereyi aşağı uzatıp kaydırma istemesin. */}
      <div className="flex flex-col gap-4 @xl:grid @xl:grid-cols-[19rem_minmax(0,1fr)]">
        {/* The badge in a drawn GitHub profile, as it will sit in the README. */}
        <figure>
          <figcaption className="sr-only">{m.readme_teaser_mock()}</figcaption>
          <GithubProfileMock
            player={player}
            className="@xl:h-full"
            readmeClassName="flex-1 items-center justify-center bg-[radial-gradient(color-mix(in_srgb,var(--foreground)_12%,transparent)_1px,transparent_1.2px)] bg-size-[14px_14px] px-2 py-6"
          >
            <div className="flex items-center justify-center" style={{ height: PREVIEW_HEIGHT }}>
              {size === "mini" ? (
                <img
                  src={svgDataUri(
                    playerBadgeSvg({ ovr: player.ovr, rarity: player.rarity, locale })
                  )}
                  alt={m.readme_badge_preview({ username: login })}
                  {...playerBadgeSize({ ovr: player.ovr, rarity: player.rarity, locale })}
                  className="my-2 h-7 w-fit drop-shadow-sm"
                />
              ) : (
                // Kartlar sunucuya gitmeden elimizdeki veriyle anında çizilir; PNG ile aynı bileşenler.
                <BadgeCardPreview
                  player={player}
                  size={size}
                  locale={locale}
                  width={previewWidth}
                />
              )}
            </div>
          </GithubProfileMock>
        </figure>

        <div className="flex min-w-0 flex-col gap-4 @xl:h-full">
          <div className="flex flex-col gap-1.5">
            <span id="readme-markdown-label" className="text-xs font-medium text-muted-foreground">
              {isCard ? m.readme_html_label() : m.readme_markdown_label()}
            </span>
            <div
              role="group"
              aria-labelledby="readme-markdown-label"
              className="flex items-start gap-2 rounded-md border bg-background py-1.5 ps-3 pe-1.5"
            >
              {/* The longest snippet, the full card's, sits hidden in the same cell, so the box keeps its height
                  when the size changes. */}
              <div className="grid min-w-0 flex-1 py-1 font-mono text-xs leading-relaxed break-all">
                <span aria-hidden className="invisible col-start-1 row-start-1">
                  {readmeBadgeSnippet(siteConfig.url, login, "full", locale)}
                </span>
                <code className="col-start-1 row-start-1 text-muted-foreground">
                  {isCard ? (
                    <>
                      {'<a href="'}
                      <span className="text-code-link">{parts.link}</span>
                      {'"><img src="'}
                      <span className="text-code-image">{parts.image}</span>
                      {'" alt="'}
                      <span className="text-code-alt">{parts.alt}</span>
                      {`" width="${parts.width}"></a>`}
                    </>
                  ) : (
                    <>
                      [![<span className="text-code-alt">{parts.alt}</span>](
                      <span className="text-code-image">{parts.image}</span>)](
                      <span className="text-code-link">{parts.link}</span>)
                    </>
                  )}
                </code>
              </div>
              <Button
                size="icon"
                variant="ghost"
                aria-label={copyLabel}
                onClick={() => copy("markdown")}
                className="size-8 shrink-0"
              >
                <CopyStateIcon copied={copied} checkClassName="text-success" />
              </Button>
            </div>
          </div>

          <ul className="flex list-disc flex-col gap-1 ps-4 text-xs text-muted-foreground">
            <li>{m.readme_how_prompt()}</li>
            {/* Both texts share one cell so the list keeps the taller one's height when the size changes. */}
            <li className="grid">
              <span
                className={cn("col-start-1 row-start-1", !isCard && "invisible")}
                aria-hidden={!isCard}
              >
                {m.readme_how_html()}
              </span>
              <span
                className={cn("col-start-1 row-start-1", isCard && "invisible")}
                aria-hidden={isCard}
              >
                {m.readme_how_markdown()}
              </span>
            </li>
          </ul>
          <div className="grid gap-2 @sm:grid-cols-2 @xl:mt-auto @xl:grid-cols-1">
            <Button onClick={() => copy("prompt")}>
              <Bot aria-hidden />
              {m.readme_copy_prompt()}
            </Button>
            <Button variant="secondary" onClick={() => copy("markdown")}>
              <Code aria-hidden />
              {copyLabel}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
