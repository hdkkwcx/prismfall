# Prismfall balance report (2026-12-10)

Findings from 97 headless runs of `index.html`, about 61 simulated hours, made with scripted pilots. **Nothing in the game was changed.** This report is input for a future balance pass.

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

## Directions to consider later (not done)
1. **Smooth the opening.**
   - Make the jump at waves 3–10 gentler: lower Lancer and Sniper damage, or debut them later.
   - Tune the Prism and Hive Mother fights for a first-time player, especially Hive Mother's wave.
   - Consider giving Vanguard a small survival edge, since it's the starting ship.
2. **Keep threat rising after wave 25.** Let the speed, bullet-speed and elite caps keep climbing slowly, or scale enemy damage with the wave.
3. **Make healing grow more slowly than kill count.** For example, cap hearts per wave, or lower the per-kill drop chance as kills per wave rise.
4. **Put bosses on the same HP curve as regular enemies.** For example, multiply by `G.hpMul` or add a quadratic term in `spawnBoss`. Then re-measure the median kill time and aim for roughly 25–40 s at every boss.
5. **Late game.** Slow the spawn-budget growth in favour of tougher, more varied enemies, and decide what a run past wave 106 is for: endless modifiers, or a clear win.

To check any change, re-run `tools/balance` and compare: where deaths happen, damage per wave, and boss kill times.
