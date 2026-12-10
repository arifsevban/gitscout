-- Players' score and rank over time. Only data is collected for now; the UI will be decided later.
-- An insert-only, reversible change. Rows are written by the hourly refresh job (gitscout_refresher);
-- the site role (gitscout_app) only reads. Nobody has delete or update.

create table gitscout.player_snapshots (
  login text not null references gitscout.players (login),
  -- All rows in one round carry the same instant; the round is grouped by this value.
  taken_at timestamptz not null,
  ovr smallint not null check (ovr between 0 and 100),
  -- Leaderboard rank: by unrounded overall score, ties broken by username.
  rank integer not null check (rank > 0),
  -- Which formula computed the score. Scores from different versions must not be compared with each other.
  score_version integer not null check (score_version > 0),
  primary key (login, taken_at)
);

create index player_snapshots_taken_at_idx on gitscout.player_snapshots (taken_at desc);

-- Data API roles have no access at all.
revoke all on gitscout.player_snapshots from public, anon, authenticated, service_role;

grant select on gitscout.player_snapshots to gitscout_app;
grant select, insert on gitscout.player_snapshots to gitscout_refresher;

alter table gitscout.player_snapshots enable row level security;
alter table gitscout.player_snapshots force row level security;

create policy player_snapshots_read on gitscout.player_snapshots for select to gitscout_app using (true);
create policy player_snapshots_refresh_read on gitscout.player_snapshots for select to gitscout_refresher using (true);
create policy player_snapshots_refresh_insert on gitscout.player_snapshots for insert to gitscout_refresher with check (true);
