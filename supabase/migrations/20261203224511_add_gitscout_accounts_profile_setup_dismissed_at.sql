-- When the owner closed the profile setup box for good; empty while it may still be offered. Kept on the account
-- rather than in the browser so the box stays closed on every device. Additive only, reversible.
alter table gitscout.accounts add column profile_setup_dismissed_at timestamptz;

grant update (profile_setup_dismissed_at) on gitscout.accounts to gitscout_app;
