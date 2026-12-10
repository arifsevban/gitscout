-- The signed-in check and the profile read a few small values out of `facts` (about 16 KB compressed a row), and
-- reading any key decompresses the whole value: every signed-in request did it for one number, and the profile
-- cache did it for every card once a day. These values now live in small generated columns, so Postgres fills
-- them on every insert and refresh, the existing rows are filled once by this statement, and neither read opens
-- `facts` any more. No new write grants: generated columns are never written directly.
-- Additive only, reversible: drop the five columns. Adding them rewrites the table once (a few seconds' lock).

alter table gitscout.players
  -- Private contributions GitHub counts when the player allows it; `null` when absent. The casts never throw on odd
  -- data, since a generated column runs on every write to players.
  add column private_contributions integer generated always as (
    case when (facts -> 'lastYear' ->> 'restricted') ~ '^\d{1,9}$'
      then (facts -> 'lastYear' ->> 'restricted')::integer end
  ) stored,
  add column social_links jsonb generated always as (facts -> 'socialLinks') stored,
  add column ai_tools jsonb generated always as (facts -> 'aiTools') stored,
  add column utc_offset_minutes integer generated always as (
    case when (facts ->> 'utcOffsetMinutes') ~ '^-?\d{1,5}$'
      then (facts ->> 'utcOffsetMinutes')::integer end
  ) stored,
  -- At most 50 `{repo, commits}` entries (maxRepositories in the GitHub query).
  add column repo_commits jsonb generated always as (facts -> 'repoCommits') stored;
