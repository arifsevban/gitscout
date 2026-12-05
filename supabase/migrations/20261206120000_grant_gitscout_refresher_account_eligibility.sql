-- Verified owners' cards refresh daily, so the refresh job needs to know which accounts are verified.
-- Only the two columns it joins on: no logins, e-mail preferences or other profile fields.
grant select (github_id, eligible) on gitscout.accounts to gitscout_refresher;

create policy accounts_refresh_read on gitscout.accounts for select to gitscout_refresher using (true);
