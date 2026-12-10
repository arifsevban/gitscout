-- The person's favorite football team; the big four for now. May be left empty. An insert-only, reversible change.
-- For the team card and, later, ranking by team. Written under the same rate limit as the other profile fields.
alter table gitscout.accounts add column favorite_team text
  check (favorite_team in ('galatasaray', 'fenerbahce', 'besiktas', 'trabzonspor'));
alter table gitscout.accounts add column favorite_team_updated_at timestamptz;

grant update (favorite_team, favorite_team_updated_at) on gitscout.accounts to gitscout_app;
