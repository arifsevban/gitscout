import { useEffect } from "react"
import type { ComponentType, ReactNode } from "react"

import { useLocation } from "@tanstack/react-router"
import {
  Bot,
  Building2,
  Calculator,
  CircleHelp,
  Coffee,
  ExternalLink,
  FileBadge,
  Flag,
  Lightbulb,
  RefreshCw,
  Shapes,
  ShieldCheck,
  TrendingDown
} from "lucide-react"

import { siteConfig } from "@/config/site.config"

import { trackEvent } from "@/lib/analytics"

import { BuyMeACoffeeButton } from "@/components/shared/BuyMeACoffeeButton"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger
} from "@/components/ui/accordion"
import { AboutBadgeExamples } from "@/features/scout/components/AboutBadgeExamples"
import { AboutPrivacyTable } from "@/features/scout/components/AboutPrivacyTable"
import { AboutRarityLegend } from "@/features/scout/components/AboutRarityLegend"
import { PageHeader } from "@/features/scout/components/PageHeader"
import { RichInlineText, RichText } from "@/features/scout/components/RichText"
import {
  ACT,
  ACTIVE_REPOS,
  COM,
  CON,
  FULL_STACK_MIN_SHARE,
  IMP,
  RARITY_THRESHOLDS,
  REFRESH,
  REP,
  SNAPSHOT_SCHEDULE,
  STAT_ORDER,
  STAT_WEIGHTS
} from "@/features/scout/constants/scoring.constants"
import { number, percent, statLabel } from "@/features/scout/helpers/player-text"
import { RATING_CEILING, RATING_FLOOR } from "@/features/scout/helpers/shown-rarity-range"
import type { StatKey } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

const STAT_DESCRIPTIONS: Record<StatKey, () => string> = {
  act: m.about_stat_act,
  imp: m.about_stat_imp,
  com: m.about_stat_com,
  rep: m.about_stat_rep,
  con: () => m.about_stat_con({ years: CON.years.span }),
  exp: m.about_stat_exp
}

const DAY_MS = 24 * 60 * 60 * 1000

/** Name of the weekday ratings are recorded on, read from the snapshot schedule so the copy can't drift. */
function snapshotWeekday(): string {
  const locale = getLocale()
  // 1 January 2023 was a Sunday, so adding `weekday` days lands on the scheduled day (0 = Sunday).
  const day = new Date(Date.UTC(2023, 0, 1) + SNAPSHOT_SCHEDULE.weekday * DAY_MS)
  const name = new Intl.DateTimeFormat(locale, { weekday: "long", timeZone: "UTC" }).format(day)
  // Turkish writes weekday names in lower case mid-sentence; English keeps the capital.
  return locale === "tr" ? name.toLocaleLowerCase(locale) : name
}

const iconMin = () => RARITY_THRESHOLDS.find((threshold) => threshold.rarity === "icon")?.min ?? 0

/** Sayılar sabitlerden okunur; mesajlar render sırasında çağrıldığı için dil değişince güncellenir. */
function faqItems() {
  // Sıra: puanla ilgili sorular önce (neden düşük, nasıl sayılır, ne zaman değişir), sonra kartın görünümü.
  return [
    {
      id: "low",
      icon: TrendingDown,
      question: m.about_faq_low_q(),
      answer: m.about_faq_low_a({ years: CON.years.span })
    },
    {
      id: "org",
      icon: Building2,
      question: m.about_faq_org_q(),
      answer: m.about_faq_org_a({
        minCommits: number(ACTIVE_REPOS.contributedMinCommits),
        maxRepos: number(ACTIVE_REPOS.max),
        share: percent(IMP.maintainerShare * 100),
        weight: percent(REP.ownOrgPrWeight * 100)
      })
    },
    {
      id: "bots",
      icon: Bot,
      question: m.about_faq_bots_q(),
      answer: m.about_faq_bots_a({
        daily: number(ACT.dailyCap),
        repo: number(ACT.repoYearCap)
      })
    },
    {
      id: "refresh",
      icon: RefreshCw,
      question: m.about_faq_refresh_q(),
      answer: m.about_faq_refresh_a({ days: REFRESH.maxAgeDays, weekday: snapshotWeekday() })
    },
    {
      id: "role",
      icon: Shapes,
      question: m.about_faq_role_q(),
      answer: m.about_faq_role_a({ share: percent(FULL_STACK_MIN_SHARE * 100) })
    },
    {
      id: "flag",
      icon: Flag,
      question: m.about_faq_flag_q(),
      answer: m.about_faq_flag_a()
    }
  ]
}

type SectionProps = {
  id: string
  title: string
  icon: ComponentType<{ className?: string; "aria-hidden"?: boolean }>
  children: ReactNode
}

function Section({ id, title, icon: Icon, children }: SectionProps) {
  return (
    // Konteyner diğer sayfalarla aynı genişlikte; okunabilirlik için bölümler dar sütunda kalır.
    <section className="flex max-w-3xl flex-col gap-3" aria-labelledby={id}>
      <h2 id={id} className="flex items-center gap-2.5 text-xl font-semibold text-balance">
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
          <Icon aria-hidden className="size-4" />
        </span>
        {title}
      </h2>
      {children}
    </section>
  )
}

// Uzun düzyazı Geist'le, bir boy büyük ve gri yerine yumuşatılmış ön plan renginde: okunabilirlik için.
const bodyClass = "max-w-prose text-base/7 text-pretty text-foreground/80"

export function AboutPage() {
  const hash = useLocation({ select: (location) => location.hash })

  // Oyuncu sayfasındaki "kartını kaldır" bağlantısı ilgili maddeye iner. Yönlendirici sayfa geçişinden
  // sonra kaydırmayı sıfırladığı için kaydırma bir sonraki turda yapılır.
  useEffect(() => {
    if (!hash) return
    const timer = setTimeout(() => {
      document.getElementById(hash)?.scrollIntoView({ block: "start" })
    }, 100)
    return () => clearTimeout(timer)
  }, [hash])

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-10 px-4 pt-6 pb-20 outline-none sm:px-6"
    >
      <PageHeader title={m.about_title()} className="max-w-3xl">
        <p className="font-mono text-pretty text-muted-foreground">
          <RichInlineText text={m.about_lead()} />
        </p>
      </PageHeader>

      <Section id="about-story" icon={Lightbulb} title={m.about_story_title()}>
        <RichText className={bodyClass} text={m.about_story_1()} />
      </Section>

      <Section id="about-stats" icon={Calculator} title={m.about_stats_title()}>
        <RichText
          className={bodyClass}
          text={m.about_score_intro({ floor: RATING_FLOOR, ceiling: RATING_CEILING })}
        />
        <dl className="surface divide-y">
          {STAT_ORDER.map((key) => (
            <div
              key={key}
              className="grid grid-cols-[1fr_auto] items-baseline gap-x-3 gap-y-0.5 px-4 py-2.5 text-sm sm:grid-cols-[6.5rem_1fr_auto]"
            >
              <dt className="order-1 font-medium">{statLabel(key)}</dt>
              <dd className="order-2 font-mono text-muted-foreground tabular-nums sm:order-3">
                {percent(STAT_WEIGHTS[key] * 100)}
              </dd>
              <dd className="order-3 col-span-2 text-pretty text-muted-foreground sm:order-2 sm:col-span-1">
                {STAT_DESCRIPTIONS[key]()}
              </dd>
            </div>
          ))}
        </dl>
        <p className={bodyClass}>
          <RichInlineText
            text={m.about_score_note({
              followers: number(COM.followers.fullAt),
              icon: iconMin()
            })}
          />
        </p>
        <AboutRarityLegend />
      </Section>

      <Section id="about-faq" icon={CircleHelp} title={m.about_faq_title()}>
        <Accordion className="surface px-4">
          {faqItems().map((item) => (
            <AccordionItem key={item.id} value={item.id}>
              <AccordionTrigger className="gap-3">
                <span className="flex items-start gap-3">
                  <span className="grid size-6 shrink-0 place-items-center rounded-md bg-primary/10 text-primary">
                    <item.icon aria-hidden className="size-3.5" />
                  </span>
                  <span className="pt-0.5 text-balance">{item.question}</span>
                </span>
              </AccordionTrigger>
              {/* Cevap, soru başlığıyla aynı boyda: uzun düzyazı akordiyonun içinde başlığı ezmesin.
                  Soldaki boşluk ikonun genişliği kadar: metin soruyla aynı hizada başlar.
                  Paragraf aralığını RichText'in gap'i verir; akordiyonun varsayılan alt boşluğu kapatılır. */}
              <AccordionContent className="pl-9 text-sm/6 text-pretty text-foreground/80 [&_p:not(:last-child)]:mb-0">
                <RichText text={item.answer} />
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </Section>

      <Section id="about-badge" icon={FileBadge} title={m.about_badge_title()}>
        <RichText className={bodyClass} text={m.about_badge_body()} />
        <AboutBadgeExamples />
      </Section>

      <Section id="about-support" icon={Coffee} title={m.about_support_title()}>
        <p className={bodyClass}>
          <RichInlineText text={m.about_support_body()} />
        </p>
        <BuyMeACoffeeButton placement="about" className="self-start" />
      </Section>

      <Section id="about-privacy" icon={ShieldCheck} title={m.about_privacy_title()}>
        <p className={bodyClass}>{m.about_privacy_intro()}</p>
        <AboutPrivacyTable />
        <p className={bodyClass}>
          <RichInlineText text={m.about_privacy_processors()} />
        </p>
        {/* "Kartının kaldırılmasını mı istiyorsun?" bağlantıları buraya iner; aynı kırmızıyla eşleşir. */}
        <div id="remove-card" className="flex scroll-mt-24 flex-col gap-1">
          <h3 className="text-sm font-semibold text-balance text-destructive">
            {m.remove_card_link()}
          </h3>
          <p className={bodyClass}>
            <RichInlineText text={m.about_privacy_removal()} />{" "}
            <a
              href={`${siteConfig.links.github}/issues/new`}
              target="_blank"
              rel="noreferrer"
              onClick={() =>
                trackEvent({ name: "outbound_clicked", target: "github_issue", placement: "about" })
              }
              className="inline-flex items-center gap-1 font-medium text-foreground underline underline-offset-4 hover:no-underline"
            >
              {m.about_privacy_issue()}
              <ExternalLink aria-hidden className="size-3.5" />
              <span className="sr-only">{m.new_tab()}</span>
            </a>
          </p>
        </div>
      </Section>
    </main>
  )
}
