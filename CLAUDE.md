@AGENTS.md

## Email

- Never send an email to anyone without the owner's explicit approval in chat, for that specific batch. Test sends go only to the owner. This also applies to scheduled tasks: they prepare and remind, they never send.
- Recipients are read live from `gitscout.accounts` at send time: monthly report to `eligible and email_weekly_at is not null` (the column keeps its old name; the UI calls it "Monthly report"), news to `email_news_at is not null`.
- Monthly report, never weekly: on the 1st of each month, after the monthly snapshot, list verified consenting accounts whose score rose versus the previous snapshot (same `score_version`) and remind the owner. No rise, no email.
- News email: at most 2 a month, never on the 1st (report day). A month is either the 7th and 21st, a single one on the 7th or the 15th, or none: the 7th needs at least 2 user-facing additions, the 15th is the fallback when the 7th was skipped, the 21st only follows a 7th. Sources are merged PRs and past sessions. Draft first, send only after approval; sent ones are logged in `docs/email-drafts/haber-gecmisi.md`.
- Drafts and previews go to `docs/email-drafts/` (ignored by git).
