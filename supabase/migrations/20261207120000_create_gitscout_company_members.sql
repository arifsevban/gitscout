-- Company leagues: everyone whose GitHub "company" field names a company is in its league without doing
-- anything. This table only holds the exceptions, keyed by the company's slug (worked out in the app):
--   member   someone whose GitHub field doesn't say so, let in by a verified member (the "guarantor")
--   pending  a request to be let in, waiting for any verified member
--   left     someone the field puts in who asked to be left out
-- Additive and reversible: dropping the table puts every league back to what the field says.

create table gitscout.company_members (
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 2 and 40),
  github_id bigint not null references gitscout.accounts (github_id) on delete cascade,
  status text not null check (status in ('member', 'pending', 'left')),
  -- Who let a member in; empty for requests and for leaving.
  approved_by bigint references gitscout.accounts (github_id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (slug, github_id)
);

create index company_members_github_id_idx on gitscout.company_members (github_id);

-- Data API roles get nothing.
revoke all on gitscout.company_members from public, anon, authenticated, service_role;

grant select, insert, delete on gitscout.company_members to gitscout_app;
grant update (status, approved_by, created_at) on gitscout.company_members to gitscout_app;

alter table gitscout.company_members enable row level security;
alter table gitscout.company_members force row level security;

create policy company_members_read on gitscout.company_members
  for select to gitscout_app using (true);
create policy company_members_insert on gitscout.company_members
  for insert to gitscout_app with check (true);
create policy company_members_update on gitscout.company_members
  for update to gitscout_app using (true) with check (true);
create policy company_members_delete on gitscout.company_members
  for delete to gitscout_app using (true);
