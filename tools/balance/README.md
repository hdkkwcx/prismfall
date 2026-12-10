# Balance tools

Headless self-play runs for measuring Prismfall's balance. The findings from the first audit are in [`docs/balance-report.md`](../../docs/balance-report.md). To check a balance change, run the same suite before and after it and compare.

The tools don't modify the game. Each run loads `index.html` in headless Chrome, injects a scripted pilot and an observation-only harness, and steps the game at a fixed 1/60 s, much faster than real time.

## Requirements
- **Node 22 or later.** The runner uses Node's built-in `WebSocket` and `fetch`.
- **Google Chrome.** The runner uses the macOS path by default. Set `CHROME=/path/to/chrome` elsewhere.
- **Python 3** for `analyze.py`. Standard library only.

## Usage

```sh
node tools/balance/batch.mjs tools/balance/specs/smoke.json   # one short run, prints each wave
node tools/balance/batch.mjs tools/balance/specs/deep.json    # skilled + average, one per ship, uncapped: where good runs end

# the full suite: 97 runs, a few minutes with the four specs in parallel
for s in perfect skilled casual-average beginner-novice; do
  node tools/balance/batch.mjs tools/balance/specs/$s.json > tools/balance/out/$s.log &
done; wait

python3 tools/balance/analyze.py

# the Daily Challenge: 14 dates × perfect/skilled/average, 70 runs, about 5 minutes
node tools/balance/batch.mjs tools/balance/specs/daily.json
python3 tools/balance/analyze_daily.py
```

- A spec can also be inline JSON, for example `'{"port":9370,"tag":"X","jobs":[{"ship":"hydra","cfg":"novice","repeat":5,"maxWave":20}]}'`.
- Job fields and their defaults:
  - `ship`: `vanguard`
  - `cfg`: `skilled` (a tier name or a full config object)
  - `policy`: `varied`
  - `repeat`: 1
  - `maxWave`: 80
  - `maxSim`: 3600 (seconds)
  - `shots`: false (when true, saves PNGs of each boss's final form and of the death)
  - `daily`: off. Set it to a date (`"2026-12-10"`) or `true` (today) to play that day's Daily Challenge instead of the waves. The run stops at a clear or a death; `maxSim` still caps it
  - `forms`: with `daily`, force the chimera's four forms, for example `"seraph,prism,hive,weaver"`
- Each spec needs its own `port`, so specs can run in parallel. Each spec should also write its own `out` file.
- Everything goes to `tools/balance/out/`, which is gitignored: one JSON line per run, the logs and the screenshots.

## Files

| File | What it does |
|---|---|
| `pilot.js` | Steers the ship through `Input.*`, the same fields the keyboard and mouse set. It samples 33 move directions and scores each against predicted bullets, enemy bodies and boss hazards (beams, lattices, tethers, rings and so on). It dashes when every direction is unsafe, and aims with lead. |
| `harness.js` | Stops the real-time loop and adds `__play(n)`, which steps the sim, auto-picks cards and records metrics. Wrappers tag every hit's source (enemy type, `contact:`, `shot:`, or `boss:<kind>:<attack>`). Each wrapper calls the original function unchanged. On the daily stage it also records time and damage per chimera form, the stage's seed (forms, mutator, loadout, arena) and the graded result. |
| `batch.mjs` | Runs the jobs in a spec. |
| `tiers.mjs` | The `TIERS` pilot presets (also used by `tools/watch.mjs`). |
| `analyze_daily.py` | For daily runs: clears, clear times, grades and where failed runs died, per tier; then time and damage per donor boss and per form slot, killing blows and damage by source. |
| `analyze.py` | Sanity checks, then summary tables: outcomes, death waves, ships, killing blows, damage per wave, boss fights, and the perfect pilot's late game. It ends with the balance-pass targets from the report (survival past wave 10, late deaths, late damage, boss kill times, short card hands). |

## Pilot tiers
- **perfect:** re-plans every frame with exact bullet paths. Superhuman: use it for power curves (DPS, boss kill times, how long the late game lasts), not for difficulty.
- **skilled, casual, average, beginner, novice:** each adds handicaps:
  - re-planning only every 0.2–0.4 s
  - not seeing bullets younger than the reaction latency
  - tracking only the nearest 5–12 bullets
  - straight-line prediction only
  - aim noise
  - from `average` down: a random choice among near-best moves, noisy bullet positions, and missed dashes

The tiers aren't calibrated against real players. Even `skilled` never died in the first audit, and after the balance pass it still reaches the suite's wave-80 cap. Treat them as a range of skill. Where and how runs die is the reliable part; exact death rates are not.

**Daily stage.** The pilot knows that cover stops enemy bullets and beams, steers around cover pieces, and while OMEN charges it heads for the nearest spot in a cover shadow, dashing through the pulse if it can't get there. Drafts are picked by the same priority list as level-ups. Daily runs are short enough that 14 dates are a usable sample, but the clear rate still swings by a few runs between batches.

**Card picks.** Picks follow a fixed priority list in `harness.js`: synergies, Second Wind, Split Shot, damage, fire rate, and so on. It rerolls weak offers, but never a hand with no regular augment in it. Overdrive cards rank just above Field Patch. The `varied` policy takes the second-best card 30% of the time.

**Known blind spots.** The pilot barely uses the Reflex mirror (it aims at enemies, not at incoming bullets) or the Wasp's after-dash haste (it only dashes in emergencies). Treat ship comparisons for those two with care.

## Gotcha
`chooseCard` ignores input for 320 ms after the card screen opens. The headless sim reaches its first level-up sooner than 320 ms after page load, so the harness sets `levelOpenedAt` far in the past, not to 0.

The first audit's data was hit by this: the first level-ups stalled until wave 3. `analyze.py` now flags any run whose number of picks doesn't equal its level − 1.
