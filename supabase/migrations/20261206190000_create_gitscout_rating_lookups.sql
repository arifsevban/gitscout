-- Players whose rating was worked out on the rating page's example, per UTC day. A signed-in viewer is kept by
-- account (and goes with it); everyone else is one anonymous row per player and day. Nothing about the
-- visitor's IP or browser is stored.

create table gitscout.rating_lookups (
  day date not null default ((now() at time zone 'utc')::date),
  login text not null
    check (login = lower(login) and login ~ '^[a-z0-9](?:[a-z0-9]|-(?=[a-z0-9])){0,38}$'),
  viewer_github_id bigint references gitscout.accounts (github_id) on delete cascade,
  count integer not null default 1 check (count > 0)
);

-- One row per day, player and viewer; anonymous lookups share the 0 slot.
create unique index rating_lookups_key on gitscout.rating_lookups (day, login, (coalesce(viewer_github_id, 0)));
create index rating_lookups_viewer_idx on gitscout.rating_lookups (viewer_github_id) where viewer_github_id is not null;

-- Data API roles get nothing; the app writes only through the function below.
revoke all on gitscout.rating_lookups from public, anon, authenticated, service_role;
alter table gitscout.rating_lookups enable row level security;
alter table gitscout.rating_lookups force row level security;

-- Counts one lookup. Logins that aren't registered players are ignored, so the table can't be filled with junk.
create function gitscout.record_rating_lookup(p_login text, p_viewer bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_login is null or not exists (select 1 from gitscout.players where login = lower(p_login)) then
    return;
  end if;

  insert into gitscout.rating_lookups as t (login, viewer_github_id)
  values (lower(p_login), p_viewer)
  on conflict (day, login, (coalesce(viewer_github_id, 0))) do update
    set count = t.count + 1;
end;
$$;

revoke all on function gitscout.record_rating_lookup(text, bigint) from public, anon, authenticated, service_role;
grant execute on function gitscout.record_rating_lookup(text, bigint) to gitscout_app;
