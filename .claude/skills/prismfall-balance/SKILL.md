---
name: prismfall-balance
description: Measure and tune Prismfall's difficulty with the headless balance suite in tools/balance (bot pilots at several skill tiers), for normal waves or the Daily Challenge. Use it when the user asks to balance, tune, make the game easier or harder, or check difficulty or fairness. Also use it after a change to damage, HP, spawn budgets, healing, boss attacks or daily constants that clearly shifts difficulty. Caps tuning at three passes per request.
argument-hint: "[daily|normal] [goal]"
---

# Balance Prismfall

Balance passes have been the slowest part of past work: about 5 minutes per suite run and 6–8 runs per feature. This skill makes each pass count and stops the loop before it eats the session.

## 1. Know the target
Read the memory notes `prismfall-balance-findings` (normal waves) and `prismfall-daily-challenge` (daily) for the user's targets, the knobs already tried, and the last results. A goal the user gives now wins. If there's no target at all, ask for one before tuning: "harder" is not a target, "skilled clears about 70%" is.

## 2. Pick the spec
All specs are in `tools/balance/specs/`; job fields are in `tools/balance/README.md`.

| Question | Spec | Size | Summary |
|---|---|---|---|
| daily difficulty | `daily.json` | 70 runs, ~5 min | `analyze_daily.py` |
| normal-wave difficulty | `perfect`, `skilled`, `casual-average`, `beginner-novice`, all four in parallel | 97 runs, a few min | `analyze.py` |
| does the harness still run? | `smoke.json` | 1 run | the log |
| where do good runs end? | `deep.json` | 14 runs, uncapped | `analyze.py out/deep.jsonl` |

For one boss, one ship or one rotation, use a small inline spec instead of a whole suite:
`node tools/balance/batch.mjs '{"port":9381,"out":"probe.jsonl","jobs":[{"daily":"2026-12-12","forms":"seraph,prism,hive,mirage","cfg":"skilled","repeat":4}]}'`

## 3. Use the baseline you have
Results live in `tools/balance/out/` (gitignored). `daily.jsonl`, `perfect.jsonl` and the rest are the last measured state. If they're newer than the last gameplay change (`ls -l` against `git log -1 --format=%cd -- index.html` and `git diff --stat`), they are the baseline: don't re-measure it.

`batch.mjs` appends to its `out` file. Before each run, move the old file aside, e.g. `mkdir -p tools/balance/out/prev && mv tools/balance/out/daily.jsonl tools/balance/out/prev/`. Otherwise old and new runs mix.

## 4. Run
- Run `node tools/check.mjs` first: a broken build wastes a 5-minute run.
- Start the suite in the background and don't poll it:
  - daily: `node tools/balance/batch.mjs tools/balance/specs/daily.json > tools/balance/out/daily.log 2>&1`
  - normal: the four-spec loop in `tools/balance/README.md`
- While it runs, read the code for the knobs you expect to turn.
- Summarize with `python3 tools/balance/analyze_daily.py` or `python3 tools/balance/analyze.py`. Compare with the baseline file: `analyze_daily.py tools/balance/out/prev/daily.jsonl`.

## 5. Tune: one or two knobs per pass
Find the biggest gap to the target in the summary: a tier's clear rate, a slow donor boss, the form where runs die, the killing blows. Change one or two knobs that address it, and write down the effect you expect before the run.

Prefer the data knobs:
- the constants at the top of the DAILY section (`CHIMERA_HP`, `CHIMERA_DONOR_K`, `CHIMERA_FORM_K`, `DAILY_DMG_MUL`, `CELL_*`, `KILL_CELL_*`, `ESCORT_*`, `OMEN_*`)
- `Director.scaling`, `budgetFor`
- `hp` and `dmg` in `BOSS_DEFS`

These are predictable. A new mechanic changes the game, so propose it to the user instead.

**Noise:** with 14 runs per tier each run is about 7%; with 28 it's about 3.5%. A difference of 3 runs or fewer is noise, so don't tune toward it.

## 6. Stop
At most **three passes** per request. Stop sooner when the target is met. After the third pass, report what's met and what's missed, plus the next knob you would try, and let the user decide whether to continue.

## 7. Report and record
- Give a small table per pass: tier, clears, median time, plus anything specific to the goal (form times, per-boss times). Include the baseline row first.
- Call them **bot-pilot numbers**. Real players differ, and the average-pilot bot is weaker than a typical player at dodging.
- Run `node tools/check.mjs` after the last edit.
- Update the matching memory note: the knobs changed (old → new), the results and the date.
- Don't commit; that's `/prismfall-release`, when the user asks.
