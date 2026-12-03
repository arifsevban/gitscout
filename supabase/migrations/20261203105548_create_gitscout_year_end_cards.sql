-- Every player's card as it stood when the year ended (midnight in Istanbul, 31 December 21:00 UTC).
-- The hourly job writes the whole year in one statement on its first run after the cutoff; the "card
-- history" page shows these cards one year after another. Insert only: no role may update or delete.

create table gitscout.year_end_cards (
  year smallint not null check (year between 2026 and 2100),
  -- Login at capture time, lower case; the page matches by github_id first, since a login can change hands.
  login text not null check (login = lower(login)),
  github_id bigint check (github_id > 0),
  ovr smallint not null check (ovr between 0 and 100),
  -- Leaderboard place: unrounded overall score, then login, the same order as player_snapshots.
  rank integer not null check (rank > 0),
  -- Formula the card was scored with; the stored card is shown as is, never rescored.
  score_version integer not null check (score_version > 0),
  -- The stored score summary (~3 KB) exactly as it was. The verified mark is read from the account on view,
  -- as on every other card, so the refresh role needs no access to accounts.
  scored jsonb not null check (jsonb_typeof(scored) = 'object' and octet_length(scored::text) <= 100000),
  -- players.country at capture time: the hand-set country the card shows.
  country text,
  captured_at timestamptz not null,
  primary key (year, login)
);

create index year_end_cards_github_id_idx on gitscout.year_end_cards (github_id);

-- Data API roles get nothing.
revoke all on gitscout.year_end_cards from public, anon, authenticated, service_role;

grant select on gitscout.year_end_cards to gitscout_app;
grant select, insert on gitscout.year_end_cards to gitscout_refresher;

alter table gitscout.year_end_cards enable row level security;
alter table gitscout.year_end_cards force row level security;

create policy year_end_cards_read on gitscout.year_end_cards for select to gitscout_app using (true);
create policy year_end_cards_refresh_read on gitscout.year_end_cards for select to gitscout_refresher using (true);
create policy year_end_cards_refresh_insert on gitscout.year_end_cards for insert to gitscout_refresher with check (true);
