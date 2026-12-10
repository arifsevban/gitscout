-- The birth date the person declared. Never shown publicly; only whether today is their birthday is computed.
-- First entry plus one correction: it can be written at most twice, then it is locked.
alter table gitscout.accounts add column birth_date date check (birth_date >= date '1900-01-01');
alter table gitscout.accounts add column birth_date_changes smallint not null default 0 check (birth_date_changes between 0 and 2);
grant update (birth_date, birth_date_changes) on gitscout.accounts to gitscout_app;
