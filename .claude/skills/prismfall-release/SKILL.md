---
name: prismfall-release
description: Commit the current Prismfall work and push it to master on GitHub, which republishes the live site at hdkkwcx.github.io/prismfall. It runs the check first and confirms the Pages build afterwards.
disable-model-invocation: true
argument-hint: "[commit summary line]"
---

# Release Prismfall

Pushing `master` publishes the game: GitHub Pages rebuilds `hdkkwcx.github.io/prismfall` from it within a minute or two. Because the result is public, this runs only when the user types `/prismfall-release`.

1. **Check first:** `node tools/check.mjs`. On a FAIL, stop and report it; don't publish a broken game.
2. **Look at the tree:** `git branch --show-current` must be `master` (otherwise ask). Then `git status --short` and `git diff --stat`.
3. **Stage files by name** (no `git add -A`). Normally that means `index.html`, `README.md`, `CLAUDE.md`, `tools/*.mjs`, `tools/balance/*` and `.claude/skills/**`.
   - Never stage `tools/out/`, `tools/balance/out/`, screenshots, `.DS_Store` or anything holding credentials.
   - If a file changed that this session's work doesn't explain, ask before including it.
4. **Write the commit message** in the repo's style (`git log -5 --format='%s%n%b'`):
   - an imperative summary line of about 72 characters or fewer (use `$ARGUMENTS` if the user gave one)
   - a blank line, then a short body of `-` bullets about what a player sees
   - a sentence on tool changes, if any
   - the attribution trailer the session's instructions ask for
5. **Commit and push:** `git commit -F -` with a heredoc, then `git push origin master`. If the push is rejected, stop and report; don't force-push or rebase without asking.
6. **Confirm the site:** `gh api repos/hdkkwcx/prismfall/pages/builds/latest --jq '.status + " " + .commit[0:7]'`.
   - `built` with the new hash means it's live.
   - `building`, or the previous hash, means it will be live in a minute or two.
   - If the call fails, report the push alone.
7. **Report:** the commit hash and summary, the files included, the push result, the Pages status and the live URL.
