-- A friend league's winners, written once per month after its points are final, so a title outlives the
-- winner leaving the league and earlier months stay on the page. Additive: drop the table to undo.

create table gitscout.league_champions (
  code text not null references gitscout.leagues (code) on delete cascade,
  -- First day of the month (UTC) the title is for.
  month date not null check (extract(day from month) = 1),
  -- A deleted account takes its titles with it, like the rest of its data.
  github_id bigint not null references gitscout.accounts (github_id) on delete cascade,
  points smallint not null check (points between 1 and 310),
  -- Several rows for one month mean a shared title.
  primary key (code, month, github_id)
);

create index league_champions_github_id_idx on gitscout.league_champions (github_id);

-- Data API roles get nothing; the app reads and adds titles but never changes or removes one.
revoke all on gitscout.league_champions from public, anon, authenticated, service_role;

grant select, insert on gitscout.league_champions to gitscout_app;

alter table gitscout.league_champions enable row level security;
alter table gitscout.league_champions force row level security;

create policy league_champions_read on gitscout.league_champions
  for select to gitscout_app using (true);
create policy league_champions_insert on gitscout.league_champions
  for insert to gitscout_app with check (true);
