-- Hides the profile's AI assist card. Verified owners turn it on in settings; for anyone else it is set by
-- hand when they ask in an issue. On players, not accounts, so both cases share one column.
-- Additive only, reversible: drop the column.
alter table gitscout.players add column ai_tools_hidden boolean not null default false;

grant update (ai_tools_hidden) on gitscout.players to gitscout_app;
