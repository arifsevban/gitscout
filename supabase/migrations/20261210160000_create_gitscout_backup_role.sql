-- Read-only role for the monthly backup that runs in the private omergulcicek/content repo.
-- It can read every table except the secrets (sessions, daily_salts) and the short-lived rate limit rows
-- (lookup_attempts), and it can change nothing. Its password is not in this file: set it separately with
-- `alter role gitscout_backup password '…'` in the SQL editor.

create role gitscout_backup with login noinherit nosuperuser nocreatedb nocreaterole noreplication nobypassrls connection limit 1;
alter role gitscout_backup set statement_timeout = '60s';
alter role gitscout_backup set idle_in_transaction_session_timeout = '15s';
alter role gitscout_backup set default_transaction_read_only = on;
alter role gitscout_backup set search_path = gitscout;

grant usage on schema gitscout to gitscout_backup;

-- RLS is on for every table, so each one also needs a read policy for this role.
do $$
declare
  t text;
begin
  foreach t in array array[
    'players', 'player_snapshots', 'accounts', 'account_months', 'account_active_days',
    'dream_team_picks', 'leagues', 'league_members', 'league_champions', 'seasons', 'year_end_cards',
    'rating_lookups', 'events', 'page_views', 'profile_views', 'duel_views', 'seen'
  ] loop
    execute format('grant select on gitscout.%I to gitscout_backup', t);
    execute format(
      'create policy %I on gitscout.%I for select to gitscout_backup using (true)',
      t || '_backup_read', t
    );
  end loop;
end
$$;
