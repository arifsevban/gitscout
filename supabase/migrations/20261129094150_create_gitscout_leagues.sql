-- Friend leagues: a small group ranked by the month's contributions. Additive and reversible.
-- The random code in the link is the only way in; whoever has it sees the league.

create table gitscout.leagues (
  code text primary key check (code ~ '^[2-9a-hjkmnp-z]{10}$'),
  name text not null
    check (
      char_length(name) between 2 and 30
      and name = btrim(name)
      and name !~ '\s{2}'
      and name !~ '[[:cntrl:]]'
    ),
  owner_id bigint not null references gitscout.accounts (github_id) on delete cascade,
  created_at timestamptz not null default now()
);

create index leagues_owner_id_idx on gitscout.leagues (owner_id);

create table gitscout.league_members (
  code text not null references gitscout.leagues (code) on delete cascade,
  github_id bigint not null references gitscout.accounts (github_id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (code, github_id)
);

create index league_members_github_id_idx on gitscout.league_members (github_id);

-- A member's points in one month, shared by all their leagues: the cache in front of GitHub while the
-- month runs and the record once it is over.
create table gitscout.account_months (
  github_id bigint not null references gitscout.accounts (github_id) on delete cascade,
  -- First day of the month (UTC).
  month date not null check (extract(day from month) = 1),
  -- Null until the first successful fetch.
  points smallint check (points between 0 and 310),
  fetched_at timestamptz,
  -- Set before asking GitHub, so requests at the same time don't ask twice.
  attempted_at timestamptz not null default now(),
  primary key (github_id, month)
);

-- Data API roles get nothing.
revoke all on gitscout.leagues, gitscout.league_members, gitscout.account_months
  from public, anon, authenticated, service_role;

grant select, insert, delete on gitscout.leagues to gitscout_app;
grant select, insert, delete on gitscout.league_members to gitscout_app;
grant select, insert on gitscout.account_months to gitscout_app;
grant update (points, fetched_at, attempted_at) on gitscout.account_months to gitscout_app;

alter table gitscout.leagues enable row level security;
alter table gitscout.leagues force row level security;
alter table gitscout.league_members enable row level security;
alter table gitscout.league_members force row level security;
alter table gitscout.account_months enable row level security;
alter table gitscout.account_months force row level security;

create policy leagues_read on gitscout.leagues for select to gitscout_app using (true);
create policy leagues_insert on gitscout.leagues for insert to gitscout_app with check (true);
create policy leagues_delete on gitscout.leagues for delete to gitscout_app using (true);
create policy league_members_read on gitscout.league_members for select to gitscout_app using (true);
create policy league_members_insert on gitscout.league_members for insert to gitscout_app with check (true);
create policy league_members_delete on gitscout.league_members for delete to gitscout_app using (true);
create policy account_months_read on gitscout.account_months for select to gitscout_app using (true);
create policy account_months_insert on gitscout.account_months for insert to gitscout_app with check (true);
create policy account_months_update on gitscout.account_months
  for update to gitscout_app using (true) with check (true);
