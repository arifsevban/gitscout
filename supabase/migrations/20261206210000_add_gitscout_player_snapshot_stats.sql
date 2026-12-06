-- The six stat values in each weekly snapshot, so a week's change can be shown per stat (the weekly email
-- compares them). Older rounds have no stats and stay null; the refresher fills them from the next round on.
-- Additive only, reversible: drop the six columns.
alter table gitscout.player_snapshots
  add column act smallint check (act between 0 and 100),
  add column imp smallint check (imp between 0 and 100),
  add column com smallint check (com between 0 and 100),
  add column rep smallint check (rep between 0 and 100),
  add column con smallint check (con between 0 and 100),
  add column exp smallint check (exp between 0 and 100);
