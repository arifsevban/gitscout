import type { ComponentType, ReactNode } from "react"

import { Link } from "@tanstack/react-router"
import {
  Bot,
  Building2,
  Calculator,
  CircleHelp,
  Coffee,
  FileBadge,
  Flag,
  Lightbulb,
  RefreshCw,
  Shapes,
  ShieldCheck,
  TrendingDown
} from "lucide-react"

import { getLangParam } from "@/helpers/localized-url"

import { BuyMeACoffeeButton } from "@/components/shared/BuyMeACoffeeButton"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger
} from "@/components/ui/accordion"
import { AboutBadgeExamples } from "@/features/scout/components/AboutBadgeExamples"
import { AboutCurveChart } from "@/features/scout/components/AboutCurveChart"
import { AboutFormulaSource } from "@/features/scout/components/AboutFormulaSource"
import { AboutRarityLegend } from "@/features/scout/components/AboutRarityLegend"
import { AboutRoleBadges } from "@/features/scout/components/AboutRoleBadges"
import { AboutScoreSteps } from "@/features/scout/components/AboutScoreSteps"
import { aboutPartsExample, AboutStatsTable } from "@/features/scout/components/AboutStatsTable"
import { AboutWeightBar } from "@/features/scout/components/AboutWeightBar"
import { AboutWorkedExample } from "@/features/scout/components/AboutWorkedExample"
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
  SNAPSHOT_SCHEDULE
} from "@/features/scout/constants/scoring.constants"
import { number, percent } from "@/features/scout/helpers/player-text"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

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
      answer: m.about_faq_role_a({ share: percent(FULL_STACK_MIN_SHARE * 100) }),
      // The role tags sit right under the role line, before the line about badges.
      extra: <AboutRoleBadges />,
      after: m.about_faq_role_badges_a()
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
        <AboutScoreSteps />
        <AboutWeightBar />
        <AboutStatsTable />
        <RichText className={bodyClass} text={aboutPartsExample()} />
        <AboutCurveChart />
        <p className={bodyClass}>
          <RichInlineText text={m.about_score_curve_note()} />
        </p>
        <p className={bodyClass}>
          <RichInlineText
            text={m.about_score_note({
              followers: number(COM.followers.fullAt),
              icon: iconMin()
            })}
          />
        </p>
        <AboutRarityLegend />
        <AboutWorkedExample />
        <h3 className="mt-2 text-base font-semibold text-balance">{m.about_excluded_title()}</h3>
        <RichText
          className={bodyClass}
          text={m.about_excluded_list({ daily: number(ACT.dailyCap) })}
        />
        <AboutFormulaSource />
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
                {"extra" in item && item.extra ? (
                  <div className="mt-2 pl-5">{item.extra}</div>
                ) : null}
                {"after" in item && item.after ? (
                  <RichText className="mt-1.5" text={item.after} />
                ) : null}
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
        <p className={bodyClass}>
          {m.about_privacy_summary()}{" "}
          <Link
            to="/{-$lang}/privacy"
            params={{ lang: getLangParam() }}
            className="font-medium text-foreground underline underline-offset-4 hover:no-underline"
          >
            {m.about_privacy_link()}
          </Link>
        </p>
      </Section>
    </main>
  )
}
