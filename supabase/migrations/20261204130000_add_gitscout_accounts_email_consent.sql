-- When the owner agreed to each kind of email; empty means no. Both are opt-in and start empty, and clearing one
-- withdraws consent. Kept apart from the session query so a missing column can never sign everyone out.
-- Additive only, reversible.
alter table gitscout.accounts add column email_weekly_at timestamptz;
alter table gitscout.accounts add column email_news_at timestamptz;

grant update (email_weekly_at, email_news_at) on gitscout.accounts to gitscout_app;
