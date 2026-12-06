import { useId } from "react"

import { Link } from "@tanstack/react-router"
import {
  columnVisibilityFeature,
  createColumnHelper,
  createSortedRowModel,
  rowSortingFeature,
  sortFn_text,
  tableFeatures,
  useTable
} from "@tanstack/react-table"
import type { ColumnVisibilityState, SortingState } from "@tanstack/react-table"
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react"
import { cn } from "cn"

import { avatarSrc } from "@/helpers/avatar-src"
import { getLangParam } from "@/helpers/localized-url"

import { useViewer } from "@/hooks/use-viewer"

import { FlagImage } from "@/features/scout/components/FlagImage"
import { GithubStarIcon } from "@/features/scout/components/GithubStarIcon"
import { HallOfFameIcon } from "@/features/scout/components/HallOfFameIcon"
import { PlayerLanguages } from "@/features/scout/components/PlayerLanguages"
import { RankChangeBadge } from "@/features/scout/components/RankChangeBadge"
import { RarityChip } from "@/features/scout/components/RarityChip"
import { TrendSparkline } from "@/features/scout/components/TrendSparkline"
import { VerifiedIcon } from "@/features/scout/components/VerifiedIcon"
import { COUNTRY_FLAG_URLS, FLAG_CLASS } from "@/features/scout/constants/country-flag.constants"
import type { Language } from "@/features/scout/constants/language.constants"
import { STAT_ORDER } from "@/features/scout/constants/scoring.constants"
import { creatorCardFor } from "@/features/scout/helpers/creator-card"
import { extraColumnLabel, extraColumnShort } from "@/features/scout/helpers/extra-column-text"
import {
  extraColumnValue,
  isExtraColumn,
  serializeExtraColumns
} from "@/features/scout/helpers/extra-columns"
import { isGithubStar } from "@/features/scout/helpers/github-star"
import { countryName, playerCountry } from "@/features/scout/helpers/player-country"
import { number, statLabel, statShort, titleText } from "@/features/scout/helpers/player-text"
import { statTier } from "@/features/scout/helpers/stat-tier"
import { useLeaderboardSearch } from "@/features/scout/hooks/use-leaderboard-search"
import {
  EXTRA_COLUMNS,
  LEADERBOARD_SORT_KEYS,
  leaderboardSearchDefaults,
  MAX_EXTRA_COLUMNS,
  SORTABLE_EXTRA_COLUMNS
} from "@/features/scout/schemas/leaderboard-search.schema"
import type {
  ExtraColumn,
  HideableColumn,
  LeaderboardSearch
} from "@/features/scout/schemas/leaderboard-search.schema"
import type { ListPlayer, RankChange, RankedPlayer } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"

const features = tableFeatures({
  columnVisibilityFeature,
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: { text: sortFn_text }
})

const helper = createColumnHelper<typeof features, RankedPlayer>()

const statColumns = STAT_ORDER.map((key) =>
  helper.accessor((player) => player.stats[key].value, {
    id: key,
    header: () => statShort(key),
    sortDescFirst: true,
    meta: { align: "center", label: () => statLabel(key) },
    cell: (info) => {
      const value = info.getValue()
      // One color like the card's stats; only an elite value stands out. A five-step scale on six columns
      // outshouted the rating chip, which stays the loudest number in the row.
      return (
        <span className={statTier(value) === "elite" ? "text-stat-elite" : "text-foreground/85"}>
          {value}
        </span>
      )
    }
  })
)

const extraColumnDefs = SORTABLE_EXTRA_COLUMNS.map((column) =>
  helper.accessor((player) => extraColumnValue(player, column), {
    id: column,
    header: () => extraColumnShort(column),
    sortDescFirst: true,
    meta: { align: "center", label: () => extraColumnLabel(column) },
    cell: (info) => number(info.getValue())
  })
)

const columns = helper.columns([
  helper.display({
    id: "rank",
    header: "#",
    enableSorting: false,
    // The body draws the rank itself: it depends on the row's place in the current sort.
    cell: () => null
  }),
  // Beside the rank it is about.
  helper.display({
    id: "change",
    header: () => <AbbreviatedHeader short={m.col_change()} label={m.col_change_label()} />,
    enableSorting: false,
    meta: { align: "center" },
    cell: ({ row }) => <RankChangeBadge change={row.original.change} />
  }),
  helper.accessor("name", {
    id: "name",
    header: () => m.col_player(),
    sortFn: "text",
    cell: ({ row }) => <PlayerCell player={row.original} />
  }),
  // İsmin hemen yanında: dar ekranda tablo yana kaymadan genel puan görünsün.
  // Tam sayı puan gösterilir ama ondalıklı puana göre sıralanır; eşitlikte alfabe değil puan karar verir.
  helper.accessor((player) => player.ovrExact, {
    id: "ovr",
    header: () => m.col_ovr(),
    sortDescFirst: true,
    meta: { align: "center", label: () => m.col_ovr_label() },
    cell: ({ row }) => <RarityChip ovr={row.original.ovr} rarity={row.original.rarity} />
  }),
  helper.accessor("position", {
    id: "position",
    header: () => m.col_position(),
    sortFn: "text",
    cell: (info) => (
      <span
        lang="en"
        data-role={info.getValue()}
        className="role-tint inline-flex h-5 items-center rounded-full px-2 text-xs font-medium whitespace-nowrap"
      >
        {info.getValue()}
      </span>
    )
  }),
  helper.display({
    id: "language",
    header: () => <AbbreviatedHeader short={m.col_language()} label={m.filter_language_label()} />,
    enableSorting: false,
    meta: { align: "center" },
    // The body draws it: the icon depends on the language filter.
    cell: () => null
  }),
  ...statColumns,
  ...extraColumnDefs,
  helper.display({
    id: "trend",
    header: () => (
      <AbbreviatedHeader short={extraColumnShort("trend")} label={extraColumnLabel("trend")} />
    ),
    enableSorting: false,
    meta: { align: "center" },
    cell: ({ row }) => <TrendSparkline weeks={row.original.trend} />
  })
])

/** A short header that also speaks its full name; the title alone isn't read by every screen reader. */
function AbbreviatedHeader({ short, label }: { short: string; label: string }) {
  return (
    <span title={label}>
      {short}
      {/* The space sits outside: accessible-name engines trim each element's own text. */}
      {label === short ? null : (
        <>
          {" "}
          <span className="sr-only">{label}</span>
        </>
      )}
    </span>
  )
}

type ColumnMeta = { align?: "center"; label?: string }

/** Sütun etiketleri fonksiyon olarak saklanır; okunduğu anda geçerli dilde yazılır. */
function readMeta(meta: unknown): ColumnMeta {
  if (typeof meta !== "object" || meta === null) return {}
  const align = "align" in meta && meta.align === "center" ? "center" : undefined
  const read: unknown = "label" in meta ? meta.label : undefined
  const label = typeof read === "function" ? String(read()) : undefined
  return { align, label }
}

function isSortKey(id: string): id is LeaderboardSearch["sort"] {
  return LEADERBOARD_SORT_KEYS.some((key) => key === id)
}

/**
 * İlk üç sıra madalya metaliyle durur: altın, gümüş, bronz. Renk yalnızca sıra rozetinde; satırdaki kart
 * türü (ör. İkon) aynen kalır, gümüş madalya bir İkon kartı gümüşe çevirmez.
 */
const MEDALS = { 1: "gold", 2: "silver", 3: "bronze" } as const

type RankCellProps = {
  rank: number
  medals: boolean
  /** The change shown under the rank on phones, where its own column would push the rating off screen. */
  change?: RankChange
}

function RankCell({ rank, medals, change }: RankCellProps) {
  const medal = medals && (rank === 1 || rank === 2 || rank === 3) ? MEDALS[rank] : undefined
  // Madalyasız sıralar da madalya genişliğinde bir kutuda ortalanır; rakamlar tek bir dikey eksende hizalanır.
  const place = medal ? (
    <RankMedal rank={rank} medal={medal} />
  ) : (
    <span className="inline-grid h-7 min-w-7 place-items-center">{rank}</span>
  )
  if (typeof change !== "number" || change === 0) return place
  return (
    // Hung below the rank so rows with and without a change keep the same height.
    <span className="relative inline-grid max-sm:-translate-y-1.5">
      {place}
      <span className="absolute top-full left-1/2 -translate-x-1/2 sm:hidden">
        <RankChangeBadge change={change} compact />
      </span>
    </span>
  )
}

/** Kurdeleli, üzerinde sıra yazan madalya; renkler kartlarla aynı nadirlik değişkenlerinden gelir. */
function RankMedal({ rank, medal }: { rank: number; medal: (typeof MEDALS)[1 | 2 | 3] }) {
  // Her madalyanın degradesi kendi kimliğiyle; aynı sayfadaki üç SVG birbirinin degradesini ezmez.
  const gradientId = useId()
  return (
    <span data-rarity={medal} className="inline-grid size-7 place-items-center">
      <span className="sr-only">{rank}</span>
      <svg aria-hidden viewBox="0 0 28 28" className="size-7 overflow-visible">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" style={{ stopColor: "var(--frame-1)" }} />
            <stop offset="55%" style={{ stopColor: "var(--bg-2)" }} />
            <stop offset="100%" style={{ stopColor: "var(--frame-2)" }} />
          </linearGradient>
        </defs>
        <path d="M6 0h5l4 10h-5z" style={{ fill: "var(--frame-2)" }} />
        <path d="M22 0h-5l-4 10h5z" style={{ fill: "var(--frame-2)" }} opacity="0.7" />
        <circle
          cx="14"
          cy="18"
          r="9.5"
          fill={`url(#${gradientId})`}
          style={{ stroke: "var(--frame-2)" }}
          strokeWidth="1"
        />
        <circle
          cx="14"
          cy="18"
          r="7.25"
          fill="none"
          style={{ stroke: "var(--frame-1)" }}
          strokeOpacity="0.7"
          strokeWidth="0.75"
        />
        <text
          x="14"
          y="18.5"
          textAnchor="middle"
          dominantBaseline="central"
          className="text-[10px] font-bold"
          style={{ fill: "var(--card-ink)" }}
        >
          {rank}
        </text>
      </svg>
    </span>
  )
}

function PlayerCell({ player }: { player: ListPlayer }) {
  const country = playerCountry(player)
  const creator = creatorCardFor(player.login)
  return (
    <Link
      to="/{-$lang}/u/$username"
      params={{ lang: getLangParam(), username: player.login }}
      className="flex items-center gap-3 rounded-sm outline-none after:absolute after:inset-0 focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      <img
        src={avatarSrc(player.avatarUrl, 36)}
        alt=""
        width={36}
        height={36}
        // A hundred rows; only the ones on screen should load.
        loading="lazy"
        className="size-9 rounded-full bg-muted outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10"
      />
      <span className="min-w-0">
        <span className="flex items-center gap-1.5">
          <span className="min-w-0 truncate font-medium text-foreground">{player.name}</span>
          {player.verified && <VerifiedIcon />}
          {isGithubStar(player.login) && <GithubStarIcon />}
          {creator ? <HallOfFameIcon creator={creator} /> : null}
          {country ? (
            <FlagImage
              src={COUNTRY_FLAG_URLS[country]}
              label={countryName(country)}
              title={countryName(country)}
              className={FLAG_CLASS}
            />
          ) : null}
        </span>
        <span className="block truncate text-xs text-muted-foreground">
          @{player.login} · {titleText(player.title)}
        </span>
      </span>
    </Link>
  )
}

type LeaderboardTableProps = {
  /** Rows with their rank in the current sort; the home page's client-sorted table counts its rows instead. */
  players: RankedPlayer[]
  /** Rows arrive sorted by the server; the table only shows the sort state and writes clicks to the URL. */
  manualSorting?: boolean
  /** Columns beside the default ones: the reader's choice, or the home page's fixed trend. */
  extraColumns?: readonly ExtraColumn[]
  /** Default columns the reader turned off. */
  hiddenColumns?: readonly HideableColumn[]
  /** The language the rows are filtered by. */
  language?: Language
}

const NO_EXTRA_COLUMNS: readonly ExtraColumn[] = []
const NO_HIDDEN_COLUMNS: readonly HideableColumn[] = []

export function LeaderboardTable({
  players,
  manualSorting = false,
  extraColumns = NO_EXTRA_COLUMNS,
  hiddenColumns = NO_HIDDEN_COLUMNS,
  language
}: LeaderboardTableProps) {
  const { search, update } = useLeaderboardSearch()
  const { data: viewer } = useViewer()
  const viewerLogin = viewer?.login.toLowerCase()
  // A table without the sorted column falls back to the default instead of sorting by something hidden.
  const sortHidden = isExtraColumn(search.sort) && !extraColumns.includes(search.sort)
  const currentSort = sortHidden
    ? { id: leaderboardSearchDefaults.sort, desc: true }
    : { id: search.sort, desc: search.dir === "desc" }
  const sorting: SortingState = [currentSort]
  // The lowest values and the alphabet don't earn medals.
  const medals = currentSort.desc && currentSort.id !== "name" && currentSort.id !== "position"
  const statsShown = !hiddenColumns.includes("stats")
  const languageShown = !hiddenColumns.includes("language")
  const full = statsShown && extraColumns.length === MAX_EXTRA_COLUMNS
  // Every column at once: narrower padding too, so the names keep a readable width.
  const tight = full && languageShown
  const changeShown = !hiddenColumns.includes("change")
  const columnVisibility: ColumnVisibilityState = Object.fromEntries([
    ["change", changeShown],
    ["position", !hiddenColumns.includes("role")],
    ["language", languageShown],
    ...STAT_ORDER.map((stat) => [stat, statsShown]),
    ...EXTRA_COLUMNS.map((column) => [column, extraColumns.includes(column)])
  ])

  const table = useTable({
    features,
    columns,
    data: players,
    state: { sorting, columnVisibility },
    manualSorting,
    // Sıralama hiç kalkmasın: üçüncü tıklamada boş tablo yerine yön değişir.
    enableSortingRemoval: false,
    onSortingChange: (updater) => {
      const next = typeof updater === "function" ? updater(sorting) : updater
      const first = next[0]
      const sort = first && isSortKey(first.id) ? first.id : leaderboardSearchDefaults.sort
      update({
        sort,
        dir: first?.desc === false ? "asc" : "desc",
        // Written out so a column that was only visible through `?sort=` stays when the sort moves away.
        ...(extraColumns.length > 0 ? { cols: serializeExtraColumns(extraColumns) } : {})
      })
    }
  })

  return (
    // Dar ekranda tablo kendi kutusunda yana kayar. Geniş ekranda sığdığı için taşma kapatılır;
    // `overflow` açıkken başlık sayfaya değil kutuya yapışır ve kaydırınca kaybolur.
    // `relative`: içerideki `sr-only` metinler mutlak konumlu; kapsayıcı olmazsa kaydırma kutusundan
    // taşıp mobilde sayfayı yana genişletir.
    <div className="surface relative overflow-x-auto lg:overflow-visible">
      <table className={cn("w-full text-sm", statsShown && "min-w-180")}>
        <caption className="sr-only">{m.table_caption()}</caption>
        <thead className="text-xs text-muted-foreground uppercase lg:sticky lg:top-0 lg:z-10">
          {table.getHeaderGroups().map((group) => (
            <tr key={group.id}>
              {group.headers.map((header) => {
                const { align, label } = readMeta(header.column.columnDef.meta)
                const sorted = header.column.getIsSorted()
                const canSort = header.column.getCanSort()
                // Sortable headers render plain strings; a full name equal to it isn't read twice.
                const headerDef = header.column.columnDef.header
                const visible =
                  canSort && typeof headerDef === "function"
                    ? headerDef(header.getContext())
                    : headerDef
                const spokenLabel = canSort && label && label !== visible ? label : undefined
                const SortIcon =
                  sorted === "asc" ? ArrowUp : sorted === "desc" ? ArrowDown : ArrowUpDown
                return (
                  <th
                    key={header.id}
                    scope="col"
                    aria-sort={
                      sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : undefined
                    }
                    className={cn(
                      // On phones the change sits under the rank instead.
                      header.column.id === "change" && "max-sm:hidden",
                      // Yapışan başlığın altından satırlar geçer; zemin opak olmalı. Köşeler kutuyla aynı yuvarlaklıkta.
                      "border-b bg-[color-mix(in_oklab,var(--muted)_40%,var(--card))] first:rounded-tl-xl last:rounded-tr-xl",
                      align === "center"
                        ? cn("py-2 text-center font-medium last:pe-3", tight ? "px-0.5" : "px-1")
                        : cn(
                            "py-2 text-left font-medium",
                            tight ? "px-2 first:ps-3 first:pe-1" : "px-3"
                          )
                    )}
                  >
                    {canSort ? (
                      <button
                        type="button"
                        onClick={header.column.getToggleSortingHandler()}
                        title={label ? m.sort_by({ label }) : undefined}
                        className={
                          sorted
                            ? "inline-flex min-h-6 items-center gap-1 rounded-sm text-foreground uppercase outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
                            : "inline-flex min-h-6 items-center gap-1 rounded-sm uppercase outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring"
                        }
                      >
                        <table.FlexRender header={header} />
                        {spokenLabel ? (
                          <>
                            {" "}
                            <span className="sr-only">{spokenLabel}</span>
                          </>
                        ) : null}
                        <SortIcon
                          aria-hidden
                          className={sorted ? "size-3.5" : "size-3.5 opacity-40"}
                        />
                      </button>
                    ) : (
                      <table.FlexRender header={header} />
                    )}
                  </th>
                )
              })}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row, rowIndex) => {
            // The signed-in developer's own row stands out, same as on the country pages.
            const mine = row.original.login.toLowerCase() === viewerLogin
            return (
              <tr
                key={row.original.login}
                aria-current={mine ? "true" : undefined}
                className={cn(
                  "border-b transition-colors last:border-0 hover:bg-muted/40",
                  mine && "bg-primary/10 hover:bg-primary/15"
                )}
              >
                {row.getVisibleCells().map((cell, index) => {
                  const { align } = readMeta(cell.column.columnDef.meta)
                  const isRank = cell.column.id === "rank"
                  return (
                    <td
                      key={cell.id}
                      className={cn(
                        cell.column.id === "change" && "max-sm:hidden",
                        isRank
                          ? cn(
                              "w-12 py-3 font-mono text-muted-foreground tabular-nums",
                              tight ? "ps-3 pe-1" : "px-3"
                            )
                          : align === "center"
                            ? cn(
                                "py-3 text-center font-mono tabular-nums last:pe-3",
                                tight ? "px-0.5" : "px-1"
                              )
                            : cn("py-3", tight ? "px-2" : "px-3"),
                        // Uzun adlar kesilir; tablo yana kaydığında isim sütunu tüm alanı yutmaz. Linkin tıklama
                        // alanı hücreye bağlı: eski WebKit `tr` üzerindeki `relative`i yok sayar, satıra bağlı alan
                        // sayfaya taşıp ana sayfadaki input'u son satırın linkiyle kaplıyordu.
                        // `isolate` keeps the name's `z-10` icons below the sticky header, which is `z-10` too.
                        // On phones the rating must fit beside the name before the table scrolls.
                        cell.column.id === "name" && "relative isolate max-w-64 max-sm:max-w-52",
                        // With many columns on, a narrower name keeps the table inside the page.
                        cell.column.id === "name" &&
                          statsShown &&
                          languageShown &&
                          extraColumns.length === MAX_EXTRA_COLUMNS - 1 &&
                          "max-w-52",
                        // The change column beside the rank takes a little more from the name.
                        cell.column.id === "name" &&
                          full &&
                          (tight && changeShown
                            ? "max-w-44"
                            : tight || extraColumns.includes("trend")
                              ? "max-w-48"
                              : "max-w-52"),
                        mine && index === 0 && "shadow-[inset_3px_0_0_var(--color-primary)]"
                      )}
                    >
                      {isRank ? (
                        <RankCell
                          rank={manualSorting ? row.original.rank : rowIndex + 1}
                          medals={medals}
                          change={changeShown ? row.original.change : undefined}
                        />
                      ) : cell.column.id === "language" ? (
                        <PlayerLanguages player={row.original} filtered={language} />
                      ) : (
                        <table.FlexRender cell={cell} />
                      )}
                    </td>
                  )
                })}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
