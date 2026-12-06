import { useState } from "react"

import { useQuery } from "@tanstack/react-query"
import { cn } from "cn"

import { Skeleton } from "@/components/ui/skeleton"
import { playerQueryOptions } from "@/features/scout/api/players.queries"
import { AboutStatCode } from "@/features/scout/components/AboutStatCode"
import { PlayerCombobox } from "@/features/scout/components/PlayerCombobox"
import { percent, rarityLabel, statLabel } from "@/features/scout/helpers/player-text"
import { sampleWorkedExample, workedExampleFor } from "@/features/scout/helpers/worked-example"
import type { WorkedExample } from "@/features/scout/helpers/worked-example"
import type { ListPlayer } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

const formatDecimals = (value: number, digits: number) =>
  new Intl.NumberFormat(getLocale(), {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  }).format(value)

const numberCell = "px-2 py-1.5 text-end font-mono text-xs tabular-nums sm:text-sm"

/**
 * A rating worked out: raw stats, times their weights, summed, then curved. It opens on the sample player;
 * picking someone loads their card the way their profile does (the same cached read and client cache), so
 * it costs no more than opening that profile.
 */
export function AboutWorkedExample() {
  const [picked, setPicked] = useState<ListPlayer | null>(null)
  const player = useQuery({
    ...playerQueryOptions(picked?.login ?? ""),
    enabled: picked !== null
  })
  const sample = sampleWorkedExample()
  const example = picked && player.data ? workedExampleFor(player.data) : picked ? null : sample

  return (
    <figure className="surface flex flex-col gap-3 p-3 sm:p-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <figcaption className="text-sm font-medium text-balance">
          {m.about_example_title({ name: example?.name ?? picked?.name ?? "" })}
          {picked ? null : (
            <span className="ms-2 text-xs font-normal text-muted-foreground">
              {m.about_example_sample()}
            </span>
          )}
        </figcaption>
        <div className="sm:w-64">
          <PlayerCombobox
            id="about-example-player"
            value={picked}
            onChange={setPicked}
            placeholder={m.about_example_pick()}
          />
        </div>
      </div>
      {example ? (
        <ExampleTable example={example} />
      ) : player.isError ? (
        <p className="text-sm text-muted-foreground">{m.about_example_error()}</p>
      ) : (
        <div className="flex flex-col gap-2" aria-busy>
          <span className="sr-only">{m.about_example_loading()}</span>
          {Array.from({ length: 8 }, (_, index) => (
            <Skeleton key={index} className="h-8 w-full" />
          ))}
        </div>
      )}
    </figure>
  )
}

function ExampleTable({ example }: { example: WorkedExample }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-xs text-muted-foreground">
            <th scope="col" className="py-1.5 pe-2 text-start font-normal">
              {m.about_parts_col_part()}
            </th>
            <th scope="col" className="hidden px-2 py-1.5 text-end font-normal sm:table-cell">
              {m.about_example_col_card()}
            </th>
            <th scope="col" className="px-2 py-1.5 text-end font-normal">
              {m.about_example_col_raw()}
            </th>
            <th scope="col" className="px-2 py-1.5 text-end font-normal">
              {m.about_example_col_weight()}
            </th>
            <th scope="col" className="py-1.5 ps-2 text-end font-normal">
              {m.about_example_col_share()}
            </th>
          </tr>
        </thead>
        <tbody>
          {example.rows.map((row) => (
            <tr key={row.key} className="border-t text-foreground/80">
              <th scope="row" className="py-1.5 pe-2 text-start font-normal">
                <span className="flex items-center gap-2">
                  <AboutStatCode statKey={row.key} />
                  <span className="hidden sm:inline">{statLabel(row.key)}</span>
                  <span className="sr-only sm:hidden">{statLabel(row.key)}</span>
                </span>
              </th>
              <td className={cn(numberCell, "hidden text-muted-foreground sm:table-cell")}>
                {row.shown}
              </td>
              <td className={numberCell}>{formatDecimals(row.raw, 1)}</td>
              <td className={cn(numberCell, "text-muted-foreground")}>
                {m.about_example_times({ weight: percent(row.weight * 100) })}
              </td>
              <td className={cn(numberCell, "pe-0")}>{formatDecimals(row.contribution, 2)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t">
            <th scope="row" colSpan={4} className="py-2 pe-2 text-start font-medium">
              {m.about_example_total()}
            </th>
            <td className={cn(numberCell, "pe-0 font-semibold text-foreground")}>
              {formatDecimals(example.total, 2)}
            </td>
          </tr>
          <tr className="border-t">
            <th scope="row" colSpan={4} className="py-2 pe-2 text-start font-medium">
              {m.about_example_rating({ rarity: rarityLabel(example.rarity) })}
            </th>
            <td className={cn(numberCell, "pe-0 font-semibold text-foreground")}>
              {m.about_example_rating_value({
                exact: formatDecimals(example.exact, 2),
                ovr: example.ovr
              })}
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  )
}
