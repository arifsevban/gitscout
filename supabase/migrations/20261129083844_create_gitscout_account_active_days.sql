-- Return visits of signed-in accounts: one row per account and UTC day, nothing about what they did.
-- Anonymous visitors stay untracked across days; the daily salt is untouched.

create table gitscout.account_active_days (
  github_id bigint not null references gitscout.accounts (github_id) on delete cascade,
  day date not null default ((now() at time zone 'utc')::date),
  primary key (github_id, day)
);

create index account_active_days_day_idx on gitscout.account_active_days (day);

-- Data API roles get nothing; the app may only add a row, never read, change or delete one.
revoke all on gitscout.account_active_days from public, anon, authenticated, service_role;
grant insert on gitscout.account_active_days to gitscout_app;

alter table gitscout.account_active_days enable row level security;
alter table gitscout.account_active_days force row level security;

create policy account_active_days_insert on gitscout.account_active_days
  for insert to gitscout_app with check (true);
