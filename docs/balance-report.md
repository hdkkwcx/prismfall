# Prismfall balance report (2026-12-10)

Findings from 97 headless runs of `index.html`, about 61 simulated hours, made with scripted pilots. The findings describe the game **before** the balance pass. The fixes that followed, with before/after numbers, are in [Update: fixes applied](#update-fixes-applied) at the end.

To reproduce, or to measure a change, use the tools in [`tools/balance/`](../tools/balance/README.md): run the same suite and compare with the numbers here.

> **Data note.** An earlier draft of this report used runs with a harness bug: the first level-ups stalled until about wave 3, which made the opening harder than real play. Every number below comes from a clean re-run. `analyze.py` now checks for that bug.

## How it was measured

- **Pilot tiers.** Each pilot steers by predicting bullets, enemy bodies and boss hazards. It picks cards from a fixed priority list; the human-like tiers pick the second-best card 30% of the time.

  | Tier | Runs | Handicaps |
  |---|---|---|
  | perfect | 1 | Re-plans every frame and sees every bullet exactly. Superhuman. Ran for 10 sim-hours. |
  | skilled | 21 | Re-plans every 0.2 s. Can't react to bullets fired less than 0.15 s ago. Tracks the 12 nearest bullets. Predicts straight lines only. Aim noise. |
  | casual | 5 | As skilled, but slower and noisier. Vanguard only. |
  | average | 14 | As casual, plus random choices among near-best moves, noisy bullet positions and missed dashes. 2 runs per ship. |
  | beginner | 28 | Slower and noisier again. 4 runs per ship. |
  | novice | 28 | The weakest tier. 4 runs per ship. |

- **Caps.** Human-like runs stop at wave 80 or 1 h of sim time.
- **Damage attribution.** Read-only wrappers tag every hit's source. The logged damage matched `G.dmgTaken` to within per-hit rounding in every run.
- **Caveat.** The tiers aren't calibrated against real players. They bracket a range of skill. Where a death happens and what causes it is more reliable than the exact death rate.

## Findings, most severe first

### 1. Difficulty is a cliff, not a curve
A run either dies in the first ~12 waves, or it almost never dies.
- **41 of the 44 deaths happened in waves 4–12.** The biggest clusters were wave 5 (Prism, 16 deaths), waves 6–9 (10) and wave 10 (Hive Mother, 10). Only 3 runs died after wave 15, at waves 17, 25 and 27.
- 52 of the 96 human-like runs survived to the wave-80 cap.
- Every skilled and casual run survived (26 of 26), and 9 of 14 average runs did.
- The perfect pilot reached **wave 292 in 10 sim-hours without dying**. It took 456 damage in total.

Mean damage taken per wave, as a share of max HP:

| Waves | Damage / wave |
|---|---|
| 1–2 | about 1% |
| 3 | 15% |
| 4 | 23% |
| 5 (Prism) | 37% |
| 6–9 | 24–29% |
| 10 (Hive Mother) | **51%**, the peak |
| 12 | 33% |
| 15–30 | 15–24% |
| 40 | 3% |
| 50+ | about 0% |

Three causes:
- **Healing grows with kill count.** Hearts drop from 1.2% of normal kills and 40% of elite kills, and each heals 22% of max HP (index.html:3213-3214, 3266). Kills per wave rise with the spawn budget `7 + 5n + n^1.4` (index.html:3038). The perfect run averaged 50 kills per wave in waves 1–10 and 644 in waves 61–80. One surviving run took 3,652 damage in total with a 360 HP cap.
- **The threat knobs stop early.**
  - Enemy speed caps at +30% around wave 26 (index.html:3027).
  - Bullet speed caps at +35% around wave 24 (index.html:3028).
  - Elite chance caps at 22% at wave 12 (index.html:3069).
- **Player power snowballs.** Upgrades multiply each other. In the perfect run, damage per second on boss waves rose from 109 at wave 5 to about 2,200 at wave 50.

### 2. Bosses get easier as the run goes on
Boss HP grows linearly at +5% per wave (`spawnBoss`, index.html:2960). Regular enemy HP grows quadratically: `1 + 0.14w + 0.005w²` (index.html:3026). At wave 45, regular enemies have 16.8× their base HP and bosses 3.6×.

Median kill time and damage dealt to the player, for human-like runs:

| Wave | Boss | Median kill | Median damage to player |
|---|---|---|---|
| 5 | Prism | 30 s | 28 |
| 10 | Hive Mother | 26 s | 38 |
| 15 | Eclipse | 22 s | 14 |
| 20 | Weaver | 23 s | 0 |
| 25 | Binary | 14 s | 0 |
| 30 | Seraph | 27 s | 15 |
| 35 | Leviathan | 7 s | 0 |
| 40 | Chronarch | 7 s | 0 |
| 45 | Mirage | 7 s | 0 |
| 50–75 | second cycle | 4–8 s | 0 |

The three newest bosses, and every final form and ultimate past wave 30, are on screen for about 7 seconds. Players will barely see that content. The perfect pilot killed Leviathan, Chronarch and Mirage in 5–6 s, and second-cycle bosses in 3–4 s.

### 3. The first two bosses decide most runs
- **Killing blows:** Prism 36%, Hive Mother 20%, Lancer contact 11%, Sniper shots 11%.
- **All damage in runs that died:** Lancer contact 27%, Sniper shots 18%, Prism 14%, Hive Mother 10%.
- So Lancers (from wave 3, 20 damage per hit, ×1.25 for elites; index.html:1343) and Snipers wear runs down. Then the wave-5 and wave-10 bosses finish them off.
- Hive Mother's wave is the single most damaging wave in the game: 51% of max HP on average.
- A skill check at the first bosses can be intended. But nothing after wave 15 comes close.

### 4. The late game becomes a long slog
In the 10-hour run, non-boss waves got longer and longer because more enemies spawned, while nothing new appeared:

| Waves | Median wave length |
|---|---|
| 1–10 | 25 s |
| 61–80 | 68 s |
| 81–106 | 92 s |
| 151–200 | 181 s |
| 251–292 | 283 s |

- Kills per wave rose from 50 to about 4,500.
- All 122 upgrade stacks (`UPGRADES` max stacks plus the 5 synergies) were used up by **wave 106**. All 194 level-ups after that offered only Field Patch or Bounty (`UTIL_UPGRADES`, index.html:1218).

### 5. Ship balance: weak signal
Deaths only happen at the beginner and novice tiers, so ships can only be compared there. Survived to cap / 8 runs each:

| Ship | Survived | Death waves |
|---|---|---|
| Bulwark | 5 / 8 | 5, 8, 10 |
| Tempest | 3 / 8 | 5, 5, 5, 10, 12 |
| Reflex | 3 / 8 | 4, 10, 10, 10, 10 |
| Wasp | 2 / 8 | 5, 5, 5, 5, 8, 8 |
| Hydra | 2 / 8 | 5, 5, 5, 10, 12, 25 |
| Aurora | 2 / 8 | 5, 5, 5, 8, 10, 17 |
| Vanguard | **0 / 8** | 4, 4, 5, 7, 7, 8, 9, 9 |

- The samples are small, and the bots barely use the Reflex mirror or the Wasp dash-haste.
- The same pattern showed up in the first, buggy data set: Vanguard worst, Bulwark best.
- Vanguard is the only starting ship, so new players face the opening cliff with the weakest hull. Bulwark's extra HP and armor carry it past the first bosses.

### 6. Minor
- Damage that survivors take over the whole run comes from Phantom shots (28%), Pulsar rings (18%), Lancer contact (14%) and Snipers (12%). Almost none of it lands after wave 40.
- **UI:** when a boss loses two phases within about a second (common from wave 20 on), the two phase banners draw on top of each other. Seen with Mirage: "THE GLASS CRACKS" under "NO MORE FAKES".

## What looks fine
- No game errors in 97 runs, which covered about 61 hours of simulated play.
- Performance stayed fine even at wave 292 with over 100 enemies on screen.
- Waves 1–2 are a gentle on-ramp.

## Directions from the audit (applied, see the update below)
1. **Smooth the opening.**
   - Make the jump at waves 3–10 gentler: lower Lancer and Sniper damage, or debut them later.
   - Tune the Prism and Hive Mother fights for a first-time player, especially Hive Mother's wave.
   - Consider giving Vanguard a small survival edge, since it's the starting ship.
2. **Keep threat rising after wave 25.** Let the speed, bullet-speed and elite caps keep climbing slowly, or scale enemy damage with the wave.
3. **Make healing grow more slowly than kill count.** For example, cap hearts per wave, or lower the per-kill drop chance as kills per wave rise.
4. **Put bosses on the same HP curve as regular enemies.** For example, multiply by `G.hpMul` or add a quadratic term in `spawnBoss`. Then re-measure the median kill time and aim for roughly 25–40 s at every boss.
5. **Late game.** Slow the spawn-budget growth in favour of tougher, more varied enemies, and decide what a run past wave 106 is for: endless modifiers, or a clear win.

To check any change, re-run `tools/balance` and compare: where deaths happen, damage per wave, and boss kill times.

## Update: fixes applied

Every change is in `index.html`. The tuning constants sit together just above `Director`: `dmgMulFor`, `budgetFor`, `heartCap`, `SIPHON_CAP`, `BOSS_HP_K`, `BOSS_HP_ADJ`, `BOSS_CYCLE_BASE`/`BOSS_CYCLE_HP` and `HIVE_LOCK`. They were tuned over four runs of the full suite (97 runs each) and compared with the original data.

### What changed

| Area | Change |
|---|---|
| Enemy damage | One multiplier, `G.dmgMul`, scales every hit on the player: 0.75 at wave 1, rising to 1.0 at wave 11, flat to wave 25, then +3% per wave (+5% per wave after wave 40). |
| Threat after wave 25 | From about wave 26, enemy speed (up to +50%, was capped at +30%) and bullet speed (up to +60%, was +35%) gain another 0.4% per wave. Elite chance gains 0.3 points per wave past wave 30 (up to 35%, was 22%). Past wave 31, enemy HP gets an extra +2% per wave on top of the old curve. |
| Healing vs kill count | Random heart drops are capped per wave: 4 before wave 30, 3 up to wave 59, then 2. Siphon heals at most 25% of max HP per wave. Before, it could heal about 500 HP a wave late in a run (5 HP on a quarter of about 400 kills). Boss hearts and the 10% wave-clear heal are unchanged. |
| Boss HP | Follows `G.hpMul`, like regular enemies. From the second cycle on, bosses use a larger base and gain +120% per cycle. Hive Mother, Seraph and Leviathan get per-boss trims. |
| Wave length | After wave 50 the spawn budget grows by only 2 per wave. |
| Overdrive cards | When the augment pool runs dry, Overdrive Core (+4% damage), Overdrive Cycler (+3% fire rate) and Overdrive Hull (+15 max HP) fill the hand. Once everything is maxed, the hand is those three plus Field Patch. Stacks add linearly and don't compound. |
| Hive Mother | The charge stops aiming for the last 0.25 s of its telegraph, and the warning box turns solid when it locks. |
| Vanguard | 120 HP (was 100). |
| Mirage | "THE GLASS CRACKS" is cleared before "NO MORE FAKES" appears. |

### Before and after

Same suite, same pilots, 97 runs each.

| Metric | Before | After |
|---|---|---|
| Beginner/novice runs alive after wave 10 | 21 / 56 | 30 / 56 |
| Vanguard, beginner/novice, alive after wave 10 | 0 / 8 | 3 / 8 |
| Where human-like runs died | 41 of 44 deaths by wave 12, none after wave 30 | 31 of 42 by wave 12, 8 in waves 13–30, 3 after wave 30 |
| Damage per wave, % of max HP, at waves 10 / 20 / 40 / 60 / 70 | 51 / 15 / 3 / 0 / 0 | 40 / 24 / 26 / 13 / 41 |
| Boss median kill time, waves 5–75 | 4–30 s | 18–38 s, every boss |
| Perfect pilot | alive at wave 292 after 10 simulated hours; waves up to 283 s | dies at wave 175 after 2.4 simulated hours; waves at most 64 s |
| Level-up hand once everything is maxed | 2 utility cards | 3 Overdrive cards plus Field Patch |

Alive after wave 10, beginner and novice, per ship (before → after): Bulwark 5 → 7, Hydra 4 → 6, Tempest 4 → 4, Aurora 3 → 4, Wasp 2 → 3, Reflex 3 → 3, Vanguard 0 → 3. Samples are 8 runs per ship.

### Still open
- **The Prism at wave 5 is still the top killer** (26% of killing blows). That's by design: the first bosses stay a real test.
- **Skilled and average pilots still don't die between waves 30 and 80.** The suite stops at wave 80, and almost all of them reach it. A follow-up without the cap (`tools/balance/specs/deep.json`, one skilled and one average run per ship) shows where those runs end now: **every one died.**
  - **Skilled runs** died at waves 115–170 (median 125), after 1.5–2.5 simulated hours.
  - **Average runs** died at waves 90–130 (median 110), after 1.0–1.7 simulated hours. One more average run died early, at wave 19.
  - **Every late death came on a boss wave**, spread across six different bosses.
  - Before the fixes, almost no damage landed after wave 40, so these runs had no end.
  - To end good runs sooner, raise the late slope in `dmgMulFor`.
- **Late game, 2026-12-11.** The target was runs ending at waves 50–90. Uncapped runs (14 skilled and 14 average, 2 per ship) after the boss-every-4th-wave change and the Tesseract:
  - **Baseline:** skilled runs died at waves 108–152 (median 112), and average runs that survived wave 40 died at 52–112 (median 100). The third-rotation Chronarch at wave 112 ended 7 skilled runs.
  - **Fix:** `dmgMulFor` now climbs +10% a wave past wave 40 (was +5%). Waves 1–40 are unchanged.
  - **Average runs** that survive wave 40 now die at waves 72–89 (median 84). All six are inside the target.
  - **Skilled runs barely moved** (median 108). The skilled pilot takes no damage from the second-rotation bosses, so hit strength doesn't reach it. A faster boss tempo per rotation (`BOSS_CYCLE_MUL` 0.133 → 0.25) didn't move it either, and was reverted.
  - Skilled runs end when third-rotation fights stretch to about 100 s. That reflects the scripted pilot's near-perfect dodging, so it isn't a reason to make the game harder. The remaining knob is `BOSS_CYCLE_HP`, which would make second-rotation fights longer.
