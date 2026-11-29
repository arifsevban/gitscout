import { Link } from "@tanstack/react-router"

import { avatarSrc } from "@/helpers/avatar-src"
import { getLangParam } from "@/helpers/localized-url"

import { PageHeader } from "@/features/scout/components/PageHeader"
import { RarityChip } from "@/features/scout/components/RarityChip"
import { TopIcon } from "@/features/scout/components/TopIcon"
import { TopProgressBar } from "@/features/scout/components/TopProgressBar"
import { LANGUAGE_MIN_SHARE } from "@/features/scout/constants/language.constants"
import { number } from "@/features/scout/helpers/player-text"
import { topName } from "@/features/scout/helpers/top-text"
import { useTopHub } from "@/features/scout/hooks/use-top-hub"
import type { TopEntry } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"

/** The "top developers" hub: countries and languages with their own page, then the ones almost there. */
export function TopHubPage() {
  const { data } = useTopHub()
  const lang = getLangParam()

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-12 px-4 pt-6 pb-20 outline-none sm:px-6"
    >
      <PageHeader title={m.top_title()}>
        <p className="max-w-2xl font-mono text-balance text-muted-foreground">{m.top_lead()}</p>
      </PageHeader>

      <TopSection
        id="countries-heading"
        title={m.top_countries_title()}
        lead={m.top_countries_lead({ min: data.countryMin })}
        entries={data.countries}
      />
      <TopSection
        id="languages-heading"
        title={m.top_languages_title()}
        lead={m.top_languages_lead({ share: LANGUAGE_MIN_SHARE * 100 })}
        entries={data.languages}
      />

      {data.upcoming.length > 0 ? (
        <section className="flex flex-col gap-4" aria-labelledby="upcoming-heading">
          <div className="flex flex-col gap-1">
            <h2 id="upcoming-heading" className="text-xl font-semibold">
              {m.top_upcoming_title()}
            </h2>
            <p className="max-w-2xl text-sm text-pretty text-muted-foreground">
              {m.top_upcoming_lead()}
            </p>
          </div>
          {/* The whole card opens the page, where the invite button lives. */}
          <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {data.upcoming.map((entry) => (
              <li key={entry.slug}>
                <Link
                  to="/{-$lang}/top/$country"
                  params={{ lang, country: entry.slug }}
                  className="surface card-lift flex h-full flex-col gap-3 p-3 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:p-4"
                >
                  {/* Long names wrap instead of being cut off in the two-column phone layout. */}
                  <span className="flex min-w-0 items-start gap-2 leading-snug font-medium">
                    <TopIcon
                      subject={entry}
                      flagClassName="mt-1 h-3.5"
                      languageClassName="mt-1 size-4"
                    />
                    <span className="min-w-0 text-pretty">{topName(entry)}</span>
                  </span>
                  {/* Pinned to the bottom so bars line up when a long name wraps to two lines. */}
                  <span className="mt-auto">
                    <TopProgressBar total={entry.total} min={entry.min} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  )
}

type TopSectionProps = { id: string; title: string; lead: string; entries: TopEntry[] }

function TopSection({ id, title, lead, entries }: TopSectionProps) {
  if (entries.length === 0) return null
  return (
    <section className="flex flex-col gap-4" aria-labelledby={id}>
      <div className="flex flex-col gap-1">
        <h2 id={id} className="text-xl font-semibold">
          {title}
        </h2>
        <p className="max-w-2xl text-sm text-pretty text-muted-foreground">{lead}</p>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {entries.map((entry) => (
          <li key={entry.slug}>
            <TopEntryCard entry={entry} />
          </li>
        ))}
      </ul>
    </section>
  )
}

function TopEntryCard({ entry }: { entry: TopEntry }) {
  const { leader } = entry
  return (
    <Link
      to="/{-$lang}/top/$country"
      params={{ lang: getLangParam(), country: entry.slug }}
      className="surface card-lift flex flex-col gap-4 p-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      <span className="flex items-center gap-2">
        <TopIcon subject={entry} flagClassName="h-4" languageClassName="size-5" />
        <span className="text-lg font-semibold">{topName(entry)}</span>
        <span className="ms-auto text-sm text-muted-foreground">
          {m.top_count({ count: number(entry.total) })}
        </span>
      </span>
      <span className="flex items-center gap-3">
        <img
          src={avatarSrc(leader.avatarUrl, 32)}
          alt=""
          width={32}
          height={32}
          loading="lazy"
          className="size-8 shrink-0 rounded-full bg-muted"
        />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-xs text-muted-foreground">{m.top_leader()}</span>
          <span className="truncate text-sm font-medium">{leader.name}</span>
        </span>
        <RarityChip ovr={leader.ovr} rarity={leader.rarity} />
      </span>
    </Link>
  )
}
