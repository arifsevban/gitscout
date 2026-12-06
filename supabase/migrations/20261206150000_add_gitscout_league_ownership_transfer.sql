-- A founder who leaves, or whose account is deleted, hands the league to its oldest member instead of
-- taking it down for everyone. Additive and reversible.

-- The app moves ownership when the founder leaves; nothing else in a league ever changes.
grant update (owner_id) on gitscout.leagues to gitscout_app;

create policy leagues_update on gitscout.leagues for update to gitscout_app using (true) with check (true);

-- The oldest member other than the founder takes over; the id breaks ties, the same order the league
-- page uses. An account whose login passed to someone else can't be shown, so it never inherits.
create function gitscout.hand_over_leagues()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update gitscout.leagues l
  set owner_id = (
    select m.github_id
    from gitscout.league_members m
    join gitscout.accounts a on a.github_id = m.github_id
    where m.code = l.code and m.github_id <> old.github_id and a.login is not null
    order by m.joined_at, m.github_id
    limit 1
  )
  where l.owner_id = old.github_id
    and exists (
      select 1
      from gitscout.league_members m
      join gitscout.accounts a on a.github_id = m.github_id
      where m.code = l.code and m.github_id <> old.github_id and a.login is not null
    );
  -- Leagues with no one else left are still removed by the owner_id cascade.
  return old;
end;
$$;

revoke all on function gitscout.hand_over_leagues() from public, anon, authenticated, service_role;

create trigger accounts_hand_over_leagues
  before delete on gitscout.accounts
  for each row execute function gitscout.hand_over_leagues();
