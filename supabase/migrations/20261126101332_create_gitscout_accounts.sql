-- Sign in with GitHub: profile claiming and sessions. An insert-only, reversible change.
-- Supabase Auth is used only as the GitHub OAuth broker; the Supabase session never reaches the browser.
-- The app keeps the session itself: the browser holds only a random key in an httpOnly cookie, and this table holds its SHA-256 digest.

create table gitscout.accounts (
  -- GitHub's immutable numeric id. The username can change; this can't.
  github_id bigint primary key check (github_id > 0),
  auth_user_id uuid not null unique,
  -- Username at the last sign-in, lower case. If another account took this name, it is cleared on the old owner.
  login text unique
    check (login = lower(login) and login ~ '^[a-z0-9](?:[a-z0-9]|-(?=[a-z0-9])){0,38}$'),
  avatar_url text not null
    check (avatar_url ~ '^https://avatars\.githubusercontent\.com/' and length(avatar_url) <= 500),
  github_created_at timestamptz not null,
  followers integer not null check (followers >= 0),
  -- An account past the threshold counts as verified and can change profile settings. Recomputed on every sign-in.
  eligible boolean not null,
  -- The person's own chosen country (ISO 3166-1 alpha-2). The valid list is checked in the app.
  country text check (country ~ '^[A-Z]{2}$'),
  country_updated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table gitscout.sessions (
  token_hash bytea primary key check (octet_length(token_hash) = 32),
  github_id bigint not null references gitscout.accounts (github_id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create index sessions_github_id_idx on gitscout.sessions (github_id);

-- Data API roles have no access at all.
revoke all on gitscout.accounts, gitscout.sessions from public, anon, authenticated, service_role;

-- App role: reads and inserts accounts and updates only the columns it needs; it cannot delete accounts.
-- It may delete sessions, to handle sign-out and clean up expired ones.
grant select, insert on gitscout.accounts to gitscout_app;
grant update (auth_user_id, login, avatar_url, github_created_at, followers, eligible, country, country_updated_at, updated_at)
  on gitscout.accounts to gitscout_app;
grant select, insert, delete on gitscout.sessions to gitscout_app;

alter table gitscout.accounts enable row level security;
alter table gitscout.accounts force row level security;
alter table gitscout.sessions enable row level security;
alter table gitscout.sessions force row level security;

create policy accounts_read on gitscout.accounts for select to gitscout_app using (true);
create policy accounts_insert on gitscout.accounts for insert to gitscout_app with check (true);
create policy accounts_update on gitscout.accounts for update to gitscout_app using (true) with check (true);
create policy sessions_read on gitscout.sessions for select to gitscout_app using (true);
create policy sessions_insert on gitscout.sessions for insert to gitscout_app with check (true);
create policy sessions_delete on gitscout.sessions for delete to gitscout_app using (true);
