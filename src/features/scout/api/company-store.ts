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
