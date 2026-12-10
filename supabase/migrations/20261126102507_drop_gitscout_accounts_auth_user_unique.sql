-- Supabase can link two GitHub accounts that share the same email to a single user; the identity is the GitHub id,
-- and the Supabase user id can repeat across several accounts.
alter table gitscout.accounts drop constraint accounts_auth_user_id_key;
