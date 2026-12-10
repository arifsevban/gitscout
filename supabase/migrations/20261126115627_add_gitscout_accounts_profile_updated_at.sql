-- For the rate limit on saving city, gender and dream team. Independent of country and of sign-in updates.
alter table gitscout.accounts add column profile_updated_at timestamptz;
grant update (profile_updated_at) on gitscout.accounts to gitscout_app;
