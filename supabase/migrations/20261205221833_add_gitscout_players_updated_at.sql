-- When a card's row last changed in any way: refresh, rescore, or a hand edit such as `country`. The list reads
-- only rows changed since its last look, so edits made straight in the database reach it without a full read.
-- Additive only, reversible: drop the trigger, the function and the column.
alter table gitscout.players add column updated_at timestamptz not null default now();

-- Existing rows start from their last known change, not from this migration: otherwise every card would look
-- changed at once and every profile would be read again one by one.
update gitscout.players set updated_at = greatest(created_at, fetched_at);

create function gitscout.touch_player_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger players_touch_updated_at
before update on gitscout.players
for each row execute function gitscout.touch_player_updated_at();

create index players_updated_at_idx on gitscout.players (updated_at);
