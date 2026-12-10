-- View and event counters. Initial data is imported from Vercel Web Analytics (source = 'vercel');
-- the site's own counts will be written to the same tables with source = 'site'.
-- Rows are permanent: no role is granted delete.

-- All Vercel page views, by path and day; raw archive.
create table gitscout.page_views (
  day date not null,
  path text not null check (char_length(path) between 1 and 2048),
  pageviews integer not null check (pageviews >= 0),
  visitors integer not null check (visitors >= 0),
  source text not null check (source in ('vercel', 'site')),
  imported_at timestamptz not null default now(),
  primary key (day, path, source)
);

-- Profile views: /u/<login>, with the language prefix and letter case merged.
create table gitscout.profile_views (
  login text not null
    check (login = lower(login) and login ~ '^[a-z0-9](?:[a-z0-9]|-(?=[a-z0-9])){0,38}$'),
  day date not null,
  views integer not null check (views >= 0),
  source text not null check (source in ('vercel', 'site')),
  primary key (login, day, source)
);
create index profile_views_day_idx on gitscout.profile_views (day, views desc);

-- Duel views: A-B and B-A are the same row, so usernames are kept in alphabetical order.
create table gitscout.duel_views (
  left_login text not null
    check (left_login = lower(left_login) and left_login ~ '^[a-z0-9](?:[a-z0-9]|-(?=[a-z0-9])){0,38}$'),
  right_login text not null
    check (right_login = lower(right_login) and right_login ~ '^[a-z0-9](?:[a-z0-9]|-(?=[a-z0-9])){0,38}$'),
  day date not null,
  views integer not null check (views >= 0),
  source text not null check (source in ('vercel', 'site')),
  check (left_login < right_login),
  primary key (left_login, right_login, day, source)
);
create index duel_views_day_idx on gitscout.duel_views (day, views desc);

-- Custom events (card request, share, badge copy...), by day and event data.
create table gitscout.events (
  day date not null,
  name text not null check (name ~ '^[a-z_]{1,64}$'),
  data jsonb not null default '{}'
    check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 2000),
  count integer not null check (count >= 0),
  visitors integer not null check (visitors >= 0),
  source text not null check (source in ('vercel', 'site')),
  primary key (day, name, data, source)
);
create index events_name_day_idx on gitscout.events (name, day);

-- Data API roles have no access; the app only reads for now.
revoke all on gitscout.page_views, gitscout.profile_views, gitscout.duel_views, gitscout.events
  from public, anon, authenticated, service_role;
grant select on gitscout.page_views, gitscout.profile_views, gitscout.duel_views, gitscout.events
  to gitscout_app;

alter table gitscout.page_views enable row level security;
alter table gitscout.page_views force row level security;
alter table gitscout.profile_views enable row level security;
alter table gitscout.profile_views force row level security;
alter table gitscout.duel_views enable row level security;
alter table gitscout.duel_views force row level security;
alter table gitscout.events enable row level security;
alter table gitscout.events force row level security;

create policy page_views_read on gitscout.page_views for select to gitscout_app using (true);
create policy profile_views_read on gitscout.profile_views for select to gitscout_app using (true);
create policy duel_views_read on gitscout.duel_views for select to gitscout_app using (true);
create policy events_read on gitscout.events for select to gitscout_app using (true);
