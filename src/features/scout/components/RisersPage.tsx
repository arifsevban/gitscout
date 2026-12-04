import { useSuspenseQuery } from "@tanstack/react-query"

import { risersQueryOptions } from "@/features/scout/api/players.queries"
import { PageHeader } from "@/features/scout/components/PageHeader"
import { RiserItem } from "@/features/scout/components/RiserItem"
import { number } from "@/features/scout/helpers/player-text"
import { groupRisers } from "@/features/scout/helpers/riser-groups"
import type { RiserGroup } from "@/features/scout/helpers/riser-groups"
import { snapshotDate } from "@/features/scout/helpers/snapshot-date"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

const groupTitle = ({ min, max }: RiserGroup) => {
  if (max === null) return m.risers_group_open({ min })
  return max === min ? m.risers_group_single({ min }) : m.risers_group_range({ min, max })
}

/** Every card whose rating rose between the last two weekly snapshots. */
export function RisersPage() {
  const { data } = useSuspenseQuery(risersQueryOptions())
  const locale = getLocale()

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-10 overflow-x-clip px-4 pt-6 pb-20 outline-none sm:px-6"
    >
      <PageHeader title={m.risers_title()} className="max-w-3xl">
        <p className="max-w-prose font-mono text-pretty text-muted-foreground">{m.risers_lead()}</p>
        <p className="text-sm text-muted-foreground">
          {data.previousAt && data.takenAt
            ? `${m.risers_period({
                from: snapshotDate(data.previousAt, locale),
                to: snapshotDate(data.takenAt, locale)
              })} · `
            : null}
          {data.nextAt
            ? m.risers_schedule({ date: snapshotDate(data.nextAt, locale, true) })
            : null}
        </p>
      </PageHeader>

      {data.entries.length === 0 ? (
        <p className="text-muted-foreground">{m.risers_empty()}</p>
      ) : (
        groupRisers(data.entries).map((group) => (
          <section
            key={group.min}
            className="flex flex-col gap-4"
            aria-labelledby={`risers-${group.min}`}
          >
            <div className="flex items-baseline gap-3">
              <h2
                id={`risers-${group.min}`}
                className="font-mono text-xl font-bold text-emerald-700 dark:text-emerald-400"
              >
                {groupTitle(group)}
              </h2>
              <span className="text-sm text-muted-foreground">
                {m.risers_group_count({ count: number(group.entries.length) })}
              </span>
            </div>
            <ol className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-7">
              {group.entries.map((entry) => (
                <li key={entry.player.login} className="flex flex-col gap-1.5">
                  <RiserItem {...entry} />
                </li>
              ))}
            </ol>
          </section>
        ))
      )}
    </main>
  )
}
