-- The company and friend league boards read every player with a company. Reading `facts` (about 16 KB a row) for
-- that took 5 to 8 seconds and hit the app role's 8 s statement timeout. The company name and the calendar's
-- monthly points now live in small generated columns, so the boards never open `facts`.
-- Additive only, reversible: drop both columns, then the function.

-- Points per month ("YYYY-MM") from a stored contribution calendar: each day counts up to 10, the league daily cap
-- (LEAGUE_DAILY_CAP in src/constants/league.constants.ts; change both together). Never throws on odd data, since
-- it runs on every write to players.
create function gitscout.calendar_month_points(p_calendar jsonb)
returns jsonb
language sql
immutable
parallel safe
set search_path = ''
as $$
  select coalesce(pg_catalog.jsonb_object_agg(m, s), '{}'::jsonb)
  from (
    select left(d ->> 'date', 7) as m,
      sum(least(case when (d ->> 'count') ~ '^\d{1,9}$' then (d ->> 'count')::int else 0 end, 10))::int as s
    from pg_catalog.jsonb_array_elements(
      case when pg_catalog.jsonb_typeof(p_calendar) = 'array' then p_calendar else '[]'::jsonb end
    ) as d
    where (d ->> 'date') ~ '^\d{4}-\d{2}'
    group by 1
  ) as x
$$;

revoke all on function gitscout.calendar_month_points(jsonb) from public, anon, authenticated, service_role;
grant execute on function gitscout.calendar_month_points(jsonb) to gitscout_app;

alter table gitscout.players
  add column company text generated always as (facts ->> 'company') stored,
  add column month_points jsonb generated always as (gitscout.calendar_month_points(facts -> 'calendar')) stored;
