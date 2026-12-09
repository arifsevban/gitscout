@AGENTS.md

## Email

- Never send an email to anyone without the owner's explicit approval in chat, for that specific batch. Test sends go only to the owner. This also applies to scheduled tasks: they prepare and remind, they never send.
- Recipients are read live from `gitscout.accounts` at send time: monthly report to `eligible and email_weekly_at is not null` (the column keeps its old name; the UI calls it "Monthly report"), news to `email_news_at is not null`.
- Monthly report, never weekly: on the 1st of each month, after the monthly snapshot, list verified consenting accounts whose score rose versus the previous snapshot (same `score_version`) and remind the owner. No rise, no email.
- News email: at most 2 a month, never on the 1st (report day). A month is either the 7th and 21st, a single one on the 7th or the 15th, or none: the 7th needs at least 2 user-facing additions, the 15th is the fallback when the 7th was skipped, the 21st only follows a 7th. Sources are merged PRs and past sessions. Draft first, send only after approval; sent ones are logged in `docs/email-drafts/haber-gecmisi.md`.
- Drafts and previews go to `docs/email-drafts/` (ignored by git).

## Release day

A release ships several PRs with one production build: merge them locally, push `master` once.

- The owner names the branches or PRs for each release. Never pick them yourself (not "all open PRs"), and skip drafts unless named.
- Start from an up-to-date `master` (`git switch master && git pull --ff-only`).
- Merge each named branch in the given order with a real merge, never a local squash: `git merge --no-ff origin/<branch> -m "<PR title> (#N)"`. This keeps every PR head reachable, so GitHub marks each PR Merged (news emails read merged PRs). `git log --first-parent` still reads like the squash log.
- On a conflict that is not trivial, stop and report it; don't guess.
- Before pushing, run `pnpm lint && pnpm typecheck && pnpm test && pnpm build` on the combined result. A failed production build is a wasted paid build and a second deploy.
- Show the list of merged PRs and ask for explicit confirmation, then run a single `git push origin master`. No pushes to PR branches or `master` in between.
- Afterwards check that every PR shows Merged and that Vercel created exactly one production deployment. Keep the branches.
