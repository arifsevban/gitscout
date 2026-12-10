#!/bin/sh
# Vercel's Ignored Build Step: exit 0 skips the build, exit 1 runs it.
# Each build is paid, so commits that only touch docs (the daily README bot, markdown, GitHub settings) are skipped.

# Dependabot branches only need CI, never a preview deployment.
case "$VERCEL_GIT_COMMIT_REF" in
  dependabot/*) [ "$VERCEL_ENV" != "production" ] && exit 0 ;;
esac

# Without the last deployed commit there is nothing to compare against, so build to be safe.
base="$VERCEL_GIT_PREVIOUS_SHA"
if [ -z "$base" ] || ! git cat-file -e "$base^{commit}" 2>/dev/null; then
  exit 1
fi

# git diff --quiet exits 0 when nothing outside these paths changed (skip) and 1 otherwise (build).
git diff --quiet "$base" HEAD -- . ':(exclude)*.md' ':(exclude).github' ':(exclude)docs' ':(exclude)promo'
