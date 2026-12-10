-- Separate role for the weekly automatic refresh. The site's role (gitscout_app) only reads and inserts;
-- permission to update the raw data belongs to this role alone, used only by the scheduled refresh job.
-- The role's password is not in this file: it is set separately from a SCRAM verifier.

create role gitscout_refresher with login noinherit nosuperuser nocreatedb nocreaterole noreplication nobypassrls connection limit 3;
alter role gitscout_refresher set statement_timeout = '15s';
alter role gitscout_refresher set idle_in_transaction_session_timeout = '15s';
alter role gitscout_refresher set search_path = gitscout;

grant usage on schema gitscout to gitscout_refresher;
grant select on gitscout.players to gitscout_refresher;
grant update (facts, scored, score_version, ovr, fetched_at) on gitscout.players to gitscout_refresher;

create policy players_refresh_read on gitscout.players for select to gitscout_refresher using (true);
create policy players_refresh_update on gitscout.players for update to gitscout_refresher using (true) with check (true);
