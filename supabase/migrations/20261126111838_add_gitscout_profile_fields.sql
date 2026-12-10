-- The person's optional profile details: city, gender and dream team. An insert-only, reversible change.
-- None of it is added to public player data; it goes only to the person themselves and to aggregate statistics.

-- Free-text city name. Letter validation happens in the app; here there are only whitespace, length and digit limits.
alter table gitscout.accounts add column city text
  check (
    char_length(city) between 2 and 60
    and city = btrim(city)
    and city !~ '\s{2}'
    and city !~ '[[:digit:][:cntrl:]]'
  );
alter table gitscout.accounts add column city_updated_at timestamptz;

-- Declared gender; may be left empty.
alter table gitscout.accounts add column gender text check (gender in ('female', 'male'));
alter table gitscout.accounts add column gender_updated_at timestamptz;

grant update (city, city_updated_at, gender, gender_updated_at) on gitscout.accounts to gitscout_app;

-- Dream team: at most five players, each once. The order (slot) is the order the person chose.
create table gitscout.dream_team_picks (
  github_id bigint not null references gitscout.accounts (github_id) on delete cascade,
  slot smallint not null check (slot between 1 and 5),
  player_login text not null references gitscout.players (login) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (github_id, slot),
  unique (github_id, player_login)
);

-- For the "most picked" counts.
create index dream_team_picks_player_login_idx on gitscout.dream_team_picks (player_login);

-- Data API roles have no access at all.
revoke all on gitscout.dream_team_picks from public, anon, authenticated, service_role;

-- The squad is deleted and rewritten on every save, so no update grant is needed.
grant select, insert, delete on gitscout.dream_team_picks to gitscout_app;

alter table gitscout.dream_team_picks enable row level security;
alter table gitscout.dream_team_picks force row level security;

create policy dream_team_picks_read on gitscout.dream_team_picks for select to gitscout_app using (true);
create policy dream_team_picks_insert on gitscout.dream_team_picks for insert to gitscout_app with check (true);
create policy dream_team_picks_delete on gitscout.dream_team_picks for delete to gitscout_app using (true);
