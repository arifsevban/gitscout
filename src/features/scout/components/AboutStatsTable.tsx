import { CON, STAT_ORDER, STAT_WEIGHTS } from "@/features/scout/constants/scoring.constants"
import { number, partLabel, percent, statLabel } from "@/features/scout/helpers/player-text"
import { STAT_PARTS } from "@/features/scout/helpers/stat-parts"
import type { PartLimit } from "@/features/scout/helpers/stat-parts"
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

/** A part's value with its unit: counts stay bare (the part's name says what they are), days and years say so. */
function partValue(value: number, part: PartLimit, approximate: boolean): string {
  // Only years keep a decimal (half of 5 years is 2.5); counts and days are whole.
  const text =
    part.unit !== "years" || approximate
      ? number(value)
      : new Intl.NumberFormat(getLocale(), { maximumFractionDigits: 1 }).format(value)
  const withUnit =
    part.unit === "days"
      ? m.about_unit_days({ n: text })
      : part.unit === "years"
        ? m.about_unit_years({ n: text })
        : text
  return approximate ? m.about_parts_approx({ value: withUnit }) : withUnit
}

const numberCell = "px-1.5 py-1.5 sm:px-2 text-end font-mono whitespace-nowrap tabular-nums"

/**
 * The six stats with their weights and, under each, the parts that make up its raw score: the most points a
 * part can add, the value that earns half of them and the value that earns all of them.
 */
export function AboutStatsTable() {
  return (
    <div className="surface overflow-x-auto">
      <table className="w-full text-sm">
        <caption className="sr-only">{m.about_stats_title()}</caption>
        <thead>
          <tr className="text-xs text-muted-foreground">
            <th scope="col" className="py-2 ps-3 pe-1.5 text-start font-normal sm:px-4">
              {m.about_parts_col_part()}
            </th>
            <th scope="col" className="px-1.5 py-2 text-end font-normal sm:px-2">
              {m.about_parts_col_max()}
            </th>
            <th scope="col" className="px-1.5 py-2 text-end font-normal sm:px-2">
              {m.about_parts_col_half()}
            </th>
            <th scope="col" className="py-2 ps-1.5 pe-3 text-end font-normal sm:ps-2 sm:pe-4">
              {m.about_parts_col_full()}
            </th>
          </tr>
        </thead>
        {STAT_ORDER.map((key) => (
          <tbody key={key} className="border-t">
            <tr>
              <th
                scope="rowgroup"
                colSpan={4}
                className="px-3 pt-3 pb-1 text-start font-normal sm:px-4"
              >
                <span className="flex items-baseline justify-between gap-3">
                  <span className="font-medium">{statLabel(key)}</span>
                  <span className="font-mono text-muted-foreground tabular-nums">
                    {percent(STAT_WEIGHTS[key] * 100)}
                  </span>
                </span>
                <span className="block text-pretty text-muted-foreground">
                  {STAT_DESCRIPTIONS[key]()}
                </span>
              </th>
            </tr>
            {STAT_PARTS[key].map((part, index, parts) => (
              <tr
                key={part.id}
                className={
                  index === parts.length - 1
                    ? "text-foreground/80 [&>td]:pb-3"
                    : "text-foreground/80"
                }
              >
                <th
                  scope="row"
                  className="py-1.5 ps-4 pe-1.5 text-start font-normal text-balance sm:ps-6 sm:pe-2"
                >
                  {partLabel(part.id)}
                </th>
                <td className={numberCell}>{number(part.max)}</td>
                <td className={numberCell}>{partValue(part.half, part, part.approximate)}</td>
                <td className={`${numberCell} pe-3 sm:pe-4`}>
                  {partValue(part.full, part, false)}
                </td>
              </tr>
            ))}
          </tbody>
        ))}
      </table>
    </div>
  )
}
