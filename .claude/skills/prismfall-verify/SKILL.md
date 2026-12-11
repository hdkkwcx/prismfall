---
name: prismfall-verify
description: Check that a change to Prismfall (index.html or tools/) works and looks right. Runs the syntax check, the headless autotests and screenshots of what changed, at a level matched to the change. Use it after every edit to the game, before saying a change is done, and whenever the user asks to test, check, run or "make sure it works", or reports something broken. It doesn't measure difficulty; that's prismfall-balance.
argument-hint: "[quick|standard] [screenshot presets...]"
---

# Verify a Prismfall change

The game is one ~6,700-line `index.html` with no type checker and no unit tests. The headless autotests and screenshots are the only evidence a change works and looks right. The checks are fast (quick ~10 s, standard ~1 min); the real cost is reading their output and images. So pick the smallest level that covers the change, and look only at screenshots that show the change.

## 1. See what changed
`git diff --stat`, then `git diff -U0 index.html | grep '^@@'`. Match the hunks to section markers (`grep -n '^// ----------' index.html`) to see which parts of the game were touched.

## 2. Pick a level
If the user named one (`$ARGUMENTS`), use it. Otherwise:
- **quick:** logic or constants in normal-mode waves, text, CSS-free tweaks, the tools themselves.
- **standard:** anything in BOSSES, ENEMIES, DAILY, TERRAIN, COMBAT drops, DRAW / HUD, UI, or MAIN (`startRun`, `step`, the autotest), or anything visual. These are where the daily's five forms and the result screens break.

## 3. Run the checks
- quick: `node tools/check.mjs`
- standard: `node tools/check.mjs all` (adds the chimera with each of the 9 boss rotations)
- If the change adds or edits player-visible text, add `node tools/check.mjs "?autotest&lang=ja&daily"` (it fails if anything on screen falls back to English), and take its screenshots with `--lang ja` too: a translation can be wider than the English.
- If the change only shows up later in a normal run, add a targeted run: `node tools/check.mjs "?autotest&wave=20&target=25"` (boss waves are multiples of 5, in `BOSS_ORDER`).

Reading the output:
- Exit 0 and "all passed" means done.
- A FAIL prints the full `AUTOTEST ...` line. `ERR=` holds the exception, and the line number in its `index.html:LINE` URL is the line in `index.html`.
- Daily messages about orphans, escorts, spawns or bullets mean something from a broken form outlived it.
- Bots are random. A slow run that passes is fine. A `NO RESULT (timed out)` or a FAIL with no `ERR=` may be a stuck bot: rerun that one query once before digging in, and say which it was.

## 4. Screenshots (standard level, or any visual change)
`node tools/shots.mjs <presets>` writes PNGs to `tools/out/shots/`. Pick the 2–4 presets that show the change:

| Changed | Presets |
|---|---|
| normal-mode HUD, enemies, waves | `wave5`, `wave20` (or the wave the enemy debuts) |
| cover, terrain, chimera form I | `form1`, `omen` |
| escorts, RELEASE | `release` |
| form breaks, repair cells, Hull Core | `shell`, `core` |
| form IV, ultimates | `final` |
| form V (true form), aspect switches, unravelling | `truef`, `unravel` |
| level-up or draft cards | `draft` |
| result screens, grades, records | `clear`, `fail` |
| menus | `title`, `hangar`, `briefing`, `howto` |

For anything else, write the moment as a condition on the game state:
`node tools/shots.mjs --query "?daily=2026-12-12&forms=seraph,hive,prism,mirage" --until "G.boss && G.boss.atk === 'ultimate'" --name seraph-ult`

Read each PNG. Check that the changed thing is actually visible. Look for overlapping or clipped text, elements off-screen, wrong colours, and leftovers from a previous state.

## 5. Fix, then report
If something fails or looks wrong and the fix is clearly a bug fix, fix it and rerun the same level. If the fix would change the design, stop and ask the user.

Report in 3–6 lines:
- the level you ran
- pass or fail, with the reason in one line
- what the screenshots show, with their full paths

If the change shifts difficulty (damage, HP, spawns, healing, attack timing), say so and suggest the prismfall-balance skill. Don't run the balance suite from here: it takes about 5 minutes per pass.
