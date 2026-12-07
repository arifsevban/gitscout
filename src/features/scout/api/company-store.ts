import { z } from "zod"

import { LEAGUE_DAILY_CAP } from "@/constants/league.constants"

import { getDb } from "@/lib/db"

import { usesSampleData } from "@/env.server"

/** A player who named an employer, with this month's points worked out from their stored calendar. */
export type CompanyPlayerRow = {
  githubId: number | null
  login: string
  company: string
  points: number
}

/** A friend league for the public ranking: its members' points, never its code (the code is the invite). */
export type FriendLeagueRow = {
  /**
   * Lets the person's own list match a row. Made from the creation time and name, never the code: a hash of
   * the code could be searched back to the invite.
   */
  key: string
  name: string
  members: { githubId: number; login: string; points: number }[]
}

export type CompanyException = {
  slug: string
  githubId: number
  login: string
  status: "member" | "pending" | "left"
  points: number
}

const pointsSql = (month: string, next: string) => getDb()`
  coalesce((
    select sum(least((d ->> 'count')::int, ${LEAGUE_DAILY_CAP}::int))
    from jsonb_array_elements(p.facts -> 'calendar') d
    where d ->> 'date' >= ${month} and d ->> 'date' < ${next}
  ), 0)::int
`

/**
 * Every player whose GitHub profile names a company. Points come from the calendar saved with the card (a week
 * old at most, a day for verified owners), so ranking a whole company costs GitHub nothing.
 */
export async function getCompanyPlayerRows(
  month: string,
  next: string
): Promise<CompanyPlayerRow[]> {
  if (usesSampleData) return []
  const sql = getDb()
  const rows = z
    .array(
      z.object({
        github_id: z.coerce.number().nullable(),
        login: z.string(),
        company: z.string(),
        points: z.coerce.number()
      })
    )
    .parse(
      await sql`
        select p.github_id, p.login, p.facts ->> 'company' as company, ${pointsSql(month, next)} as points
        from players p
        where coalesce(btrim(p.facts ->> 'company'), '') <> ''
      `
    )
  return rows.map((row) => ({
    githubId: row.github_id,
    login: row.login,
    company: row.company,
    points: row.points
  }))
}

/** Friend leagues with at least `minMembers`, scored the same way as companies. */
export async function getFriendLeagueRows(
  month: string,
  next: string,
  minMembers: number
): Promise<FriendLeagueRow[]> {
  if (usesSampleData) return []
  const sql = getDb()
  const rows = z
    .array(
      z.object({
        key: z.string(),
        name: z.string(),
        members: z.array(
          z.object({ github_id: z.coerce.number(), login: z.string(), points: z.coerce.number() })
        )
      })
    )
    .parse(
      await sql`
        select left(encode(sha256(convert_to(l.created_at::text || ':' || l.name, 'UTF8')), 'hex'), 12) as key, l.name,
          jsonb_agg(jsonb_build_object(
            'github_id', m.github_id, 'login', p.login,
            -- The league's own page scores from account_months, refreshed hourly; the calendar only fills gaps.
            'points', coalesce(am.points, ${pointsSql(month, next)})
          )) as members
        from leagues l
        join league_members m on m.code = l.code
        join players p on p.github_id = m.github_id
        left join account_months am on am.github_id = m.github_id and am.month = ${month}::date
        group by l.code, l.name
        having count(*) >= ${minMembers}
      `
    )
  return rows.map((row) => ({
    key: row.key,
    name: row.name,
    members: row.members.map((member) => ({
      githubId: member.github_id,
      login: member.login,
      points: member.points
    }))
  }))
}

/** Postgres' "relation does not exist": the table's migration hasn't run where this build does. */
const isMissingTable = (error: unknown) =>
  typeof error === "object" && error !== null && "code" in error && error.code === "42P01"

/**
 * Everyone let in, waiting or left out, for one company or all of them. The leagues work from the GitHub field
 * alone until the table exists, so a build that reaches a database before its migration still answers.
 */
export async function getCompanyExceptions(
  month: string,
  next: string,
  slug?: string
): Promise<CompanyException[]> {
  if (usesSampleData) return []
  const sql = getDb()
  try {
    const rows = z
      .array(
        z.object({
          slug: z.string(),
          github_id: z.coerce.number(),
          login: z.string(),
          status: z.enum(["member", "pending", "left"]),
          points: z.coerce.number()
        })
      )
      .parse(
        await sql`
          select c.slug, c.github_id, a.login, c.status, ${pointsSql(month, next)} as points
          from company_members c
          join accounts a on a.github_id = c.github_id
          left join players p on p.github_id = c.github_id
          where a.login is not null ${slug ? sql`and c.slug = ${slug}` : sql``}
          order by c.created_at
        `
      )
    return rows.map((row) => ({
      slug: row.slug,
      githubId: row.github_id,
      login: row.login,
      status: row.status,
      points: row.points
    }))
  } catch (error) {
    if (!isMissingTable(error)) throw error
    console.error("[company] company_members is missing; run its migration", error)
    return []
  }
}

/** Sets the person's standing in a company's league; `null` removes it, back to what GitHub says. */
export async function setCompanyStatus(
  slug: string,
  githubId: number,
  status: CompanyException["status"] | null,
  approvedBy: number | null = null
): Promise<void> {
  const sql = getDb()
  if (status === null) {
    await sql`delete from company_members where slug = ${slug} and github_id = ${githubId}`
    return
  }
  await sql`
    insert into company_members (slug, github_id, status, approved_by)
    values (${slug}, ${githubId}, ${status}, ${approvedBy})
    on conflict (slug, github_id) do update
      set status = excluded.status, approved_by = excluded.approved_by, created_at = now()
  `
}

/** What the person's own GitHub profile says about where they work, from their saved card. */
export async function getOwnCompany(githubId: number): Promise<string | null> {
  if (usesSampleData) return null
  const sql = getDb()
  const [row] = z
    .array(z.object({ company: z.string().nullable() }))
    .parse(
      await sql`select p.facts ->> 'company' as company from players p where p.github_id = ${githubId}`
    )
  return row?.company ?? null
}
