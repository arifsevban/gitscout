import { cn } from "cn"

import { AboutStatCode } from "@/features/scout/components/AboutStatCode"
import { percent, rarityLabel, statLabel } from "@/features/scout/helpers/player-text"
import { workedExample } from "@/features/scout/helpers/worked-example"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

const oneDecimal = (value: number) =>
  new Intl.NumberFormat(getLocale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(
    value
  )

const twoDecimals = (value: number) =>
  new Intl.NumberFormat(getLocale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(
    value
  )

const numberCell = "px-2 py-1.5 text-end font-mono text-xs tabular-nums sm:text-sm"

/** One sample player's rating worked out: raw stats, times their weights, summed, then curved. */
export function AboutWorkedExample() {
  const example = workedExample()
  if (!example) return null

  return (
    <figure className="surface flex flex-col gap-2 overflow-x-auto p-3 sm:p-4">
      <figcaption className="text-sm font-medium text-balance">
        {m.about_example_title({ name: example.name })}
      </figcaption>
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
              <td className={numberCell}>{oneDecimal(row.raw)}</td>
              <td className={cn(numberCell, "text-muted-foreground")}>
                {m.about_example_times({ weight: percent(row.weight * 100) })}
              </td>
              <td className={cn(numberCell, "pe-0")}>{twoDecimals(row.contribution)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t">
            <th scope="row" colSpan={4} className="py-2 pe-2 text-start font-medium">
              {m.about_example_total()}
            </th>
            <td className={cn(numberCell, "pe-0 font-semibold text-foreground")}>
              {twoDecimals(example.total)}
            </td>
          </tr>
          <tr className="border-t">
            <th scope="row" colSpan={4} className="py-2 pe-2 text-start font-medium">
              {m.about_example_rating({ rarity: rarityLabel(example.rarity) })}
            </th>
            <td className={cn(numberCell, "pe-0 font-semibold text-foreground")}>
              {m.about_example_rating_value({
                exact: twoDecimals(example.exact),
                ovr: example.ovr
              })}
            </td>
          </tr>
        </tfoot>
      </table>
    </figure>
  )
}
