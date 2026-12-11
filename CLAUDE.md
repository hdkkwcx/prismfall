# Prismfall

A neon top-down shooter in one file: `index.html` (HTML + CSS + one inline `<script>`, about 6,700 lines). It has no assets, dependencies or build step; open the file in a browser and it runs from `file://`, so no ES modules or fetches. Live at `hdkkwcx.github.io/prismfall`, which GitHub Pages deploys from `master`.

## Rules
- Keep the game in the single `index.html`. Tools live in `tools/`.
- Daily-only code must be a no-op in normal mode: gate it on `G.mode === 'daily'` or `G.chimera`. Terrain helpers return early when `G.terrain` is empty.
- Runs that aren't "real" never touch saved progress: `Meta.tracking()` (ship unlocks), `DailyStore.tracking()` (daily bests, attempts, streak) and `Codex.tracking()` (Codex and Records: real normal and daily runs). A new dev flag that changes a run must be excluded there.
- After a change, verify it at the level it needs (see below) before saying it's done. Report bot balance numbers as bot-pilot numbers, not player numbers.
- Commit or push only when the user asks. Commit messages follow `git log`: an imperative summary line, a short body of `-` bullets about what a player sees, then the attribution line.
- Player-visible text goes through `T()` and needs a `TR` row in all five languages (see Recipes → Text). The autotest's `i18nSelfTest` fails on a missing, stale or malformed row.
- Update `README.md` (How to play, Daily Challenge, Developer flags) when player-visible behaviour or a flag changes, and mirror player-facing changes in `README.ja.md`, `README.zh-CN.md`, `README.zh-TW.md` and `README.ko.md`. They translate the player sections only; Run locally and Developer flags are English-only.

## Finding your way in index.html
Line numbers drift; navigate by section marker, then read a slice:
`grep -n '^// ----------' index.html` and `grep -n '^function name\|^const NAME' index.html`. Don't read the whole file.

| Section marker | What's there |
|---|---|
| CORE | `QS` and the URL flags (`DEBUG`, `AUTOTEST`, `BENCH`, `START_WAVE`), `STEP` (1/60), RNG (`mulberry32`, `cyrb53`, `chance`, `pick`), `COL` palette, `Store` (localStorage, keys prefixed `prismfall.`), `Settings` (incl. `lang`), `T()` / `LANG` / `CJK` |
| Global game state | `G`: everything about the current run (`G.enemies`, `G.pickups`, `G.boss`, `G.mode`, `G.timers`...) |
| INPUT / AUDIO / MUSIC | `Input.*`, synthesized `SFX.*`, generative music |
| RENDER / FX | canvas, camera, glow sprites, particles, `ring`, `floatText` |
| PLAYER / SHIPS | `player`, weapons, dash, `hurtPlayer`; `SHIPS` and `Meta` (unlocks, `Meta.tracking`) |
| UPGRADES | `UPGRADES` (augments: `id, name, icon, rar, max, desc(), apply(p)`, synergies add `req: [ids]`), `rollChoices`, `applyUpgrade` |
| ENEMIES | `fireEnemyBullet`, `ENEMY_DEFS` (`ENEMY_TYPES` is its keys), `spawnEnemy` |
| BOSSES | `BOSS_DEFS`, `BOSS_ORDER` (wave 4, 8, ... 40 in this order; `BOSS_EVERY` sets the cadence; a boss added later needs a `DAILY_FROM` date so past dailies don't move), `updateBoss` (attack picker), `resetAttackState` |
| DIRECTOR | `Director.scaling(n)` (enemy HP/speed/damage per wave), `startWave`, `pickType`, `queueSpawn` (telegraphed spawns) |
| DAILY | all daily constants at the top, `DailyStore`, `makeDaily(key)`, `dailyTerrain`, `spawnChimera`, `chimeraShift`, `chimeraHop` (form V aspect switch), `releaseAttack`, `omenAttack`, `dropRepairs`, `dailyKillDrop`, archive & practice (`dailySel`, `ARCHIVE_DAYS`, `G.dailyPractice`, `G.dailyStart`, `fillDaily`), bounties (`BOUNTIES`, `dailyBounties`, `bountyEnd`, `bountyForm`, `bountyTick`, `bountyKill`), splits (`chimeraSplits`, `C.best`, saved per form in `DailyStore.finish`), `dailyResult` |
| COMBAT | `after(t, fn)` timers, `damageEnemy`, `killEnemy` (drops), `bossDeath`, `spawnPickup` / `collectPickup`, `gainXp` |
| sim step | `updateEnemies`, bullets, `updatePickups` |
| TERRAIN | cover: `makeCover`, `coverAt`, `coverBetween`, `rayCover`, `damageCover`, `updateTerrain`, `drawTerrain` |
| DRAW world / DRAW HUD | `render()`, `drawEnemies`, pickups, `drawHUD`, `drawChimeraBars` |
| UI | `SCREENS`, `setState`, title / hangar / codex (`Codex`, `CODEX_NOTES`, `codexEntity` previews) / daily briefing / level-up (`openLevelUp`, `chooseCard`) / death screens (`renderDailyDeath`, share card `dailyShareText` / `shareDaily`) |
| RECORDS | lifetime stats and achievements (title "Records"): `lifeDefaults` (saved as `Meta.d.life`), `ACHIEVEMENTS`, `Ach.check`, `Life.*` hooks (`Life.end` logs a run once, via `G.logged`), `achPop` (corner popup), `renderRecords`, `recordsSelfTest` |
| I18N (just before MAIN) | `LANGS`, `LANG_FONTS`, `TR` (one row per string: English, 日本語, 简体中文, 繁體中文, 한국어), `browserLang` / `pickLang` / `setLang` (`?lang=` flag), `trFields` (translating getters on the data tables), `i18nSourceKeys`, `i18nSelfTest` |
| MAIN | `startRun(attract, mode)`, demo bot (`botInput`), `step(dt)`, `frameBody` / `frame` (real-time loop), `runAutotest` |

## Recipes
- **Text:** write the English in place inside `T()`, with placeholders for values: `T('WAVE {n}', { n })`, not `'WAVE ' + n`. Then add a `TR` row: `[English, ja, zh-Hans, zh-Hant, ko]`, keeping every `{placeholder}` and HTML tag. The English is the key, so editing it orphans the row: change both. Names and descriptions in data tables (SHIPS, UPGRADES, ENEMY_DEFS, BOSS_DEFS, ACHIEVEMENTS, MUTATORS, BOUNTIES, RARITY) stay plain English; `trFields` makes them translate, so they still need rows. A static HTML element gets `data-i18n`, and its row's key is its innerHTML as the browser serialises it (`node tools/check.mjs` names any missing key).
- **Translation voice:** flavor lines (boss epithets and finishers, chimera names and taglines, achievement, mutator, bounty and arena names, story banners, result titles) are short, restrained phrases in every language: noun phrases, not sentences, no addressing the player, about 5 CJK characters or 6 Hangul syllables (boss epithets 6 / 8). Restraint beats ornament; a plain term that is already clean (全反射, 時間停止) stays. Instructions, tips, controls and game terms (form, shell, core, true form, aspect, omen) stay plain. One `TR` row can serve two tables (`'Overclock'` is both an augment and a mutator), so check `grep -c` before rewording a name.
- **Enemy type:** add an entry to `ENEMY_DEFS` (`name, hp, r, speed, color, xp, score, dmg, cost, minWave, weight`, optional `cap(n)`, `summon`, plus `update(e, dt)` and `draw(e, x, y)`). `minWave` makes the Director announce it that wave. Add it to README "What's inside" (and the four translated READMEs), add `TR` rows for its name and tip, and give it a `CODEX_NOTES` tip (so does a new boss; the autotest fails without one, and a summon also needs a `CODEX_FROM` parent).
- **Boss attack:** add `attacks.name(e, dt, t)` to the boss in `BOSS_DEFS`, returning `true` when it's finished (`t` is time in the attack), and put it in `seq`. Clear any per-attack state on `e` when it ends and in `resetAttackState`, or it fires only once. Phase changes go in `onPhase2` / `onPhase3`.
- **Achievement:** add to `ACHIEVEMENTS`: a counter (`n` and `val(L, M)`, from `Meta.d.life` and `Meta.d`) or a feat (`flag`, set in `L.flags` by a `Life.on*` hook). `recordsSelfTest` fails the autotest if an empty profile earns it or its maxed-out `full` profile can't, so extend `full` for a new counter or flag. Players who already meet it get it silently on their next load. Add `TR` rows for its name and desc.
- **Augment:** add to `UPGRADES`, with `TR` rows for its name and each `desc()` text. A `desc` that includes a number calls `T()` itself and sets `descT: true`. The HUD icon row and the daily loadout pick it up automatically.
- **Pickup kind:** `spawnPickup` (radius, colour), `collectPickup` (effect), `updatePickups` (magnet, lifetime), the pickup drawing in DRAW world. The balance harness counts kinds by itself.
- **Daily tuning:** the constants at the top of the DAILY section (`DAILY_DMG_MUL`, `CHIMERA_HP`, `CHIMERA_DONOR_K`, `CHIMERA_ESCORT`, `CELL_*`, `KILL_CELL_*`, `OMEN_*`, `BOUNTY_*`...). Grades and score judge damage taken at `DAILY_DMG_REF` (the old 1.1× hit strength), so changing `DAILY_DMG_MUL` doesn't shift the grades; leave `DAILY_DMG_REF` alone. Bounties draw from their own seed stream: adding one to `BOUNTIES` doesn't move any day's boss, loadout or arena.
- **Language:** add `[code, native name]` to `LANGS`, a column to every `TR` row (by script), its fonts in `LANG_FONTS` and a `:root:lang()` CSS rule, a match in `browserLang`, a `README.<code>.md`, and a link in every README's language bar.
- **Dev flag:** read it from `QS` in CORE, exclude it from the tracking functions if it changes a run, and add a row to README "Developer flags".

## Gotchas
- Data-table display fields (`name`, `desc`, `perk`, `sub`, `ult`, `label`, `unlock.text`) are translating getters: use ids in logic, and never assign to them.
- A few scopes have a local named `T` (`Input.touch` in the input code, a boss's `twin` in Binary, `bossDeath`, `chimeraShed`). `T()` can't be called inside them.
- Don't put a quoted string right after `T(` in a comment: `i18nSourceKeys` scans the whole script and would read it as a key.
- `chooseCard` ignores input for 320 ms after the card screen opens. Headless code that picks cards must set `levelOpenedAt` far in the past, or call `applyUpgrade` directly.
- Headless tools stop the real-time loop (`frame = function () {}`) and call `step(STEP)` themselves. Anything driven by `frameBody` (like the dying-to-dead timer) must be emulated.
- The autotest bot and pilots are random: normal `?autotest&target=11` takes 200–600 s of sim time; judge PASS/FAIL, not exact numbers.
- `?daily=YYYY-MM-DD` plays another day; `?forms=a,b,c,d` forces the chimera's forms (and turns off daily record-keeping).
- Chrome headless shares nothing between runs: the tools use a throwaway profile and clear `localStorage` on each load.

## Verifying a change
Use the `prismfall-verify` skill. The levels:

| Level | When | Command | Time |
|---|---|---|---|
| quick | any edit | `node tools/check.mjs` (syntax, autotest to wave 11, today's daily) | ~10 s |
| standard | bosses, enemies, the daily, UI or drawing | `node tools/check.mjs all` (adds the chimera with each of the 10 boss rotations) + `node tools/shots.mjs <presets>` for what changed, then look at the PNGs | ~1–2 min |
| full | difficulty or balance changes | the `prismfall-balance` skill (`tools/balance/`) | ~5 min per pass |

- Text changes: `node tools/check.mjs "?autotest&lang=ja&daily"` (a `?lang=` autotest fails if anything on screen falls back to English) and `node tools/shots.mjs --lang ja <presets>` (PNGs named `<preset>-ja.png`).
- `node tools/check.mjs syntax` is the instant syntax-only check. Custom autotests: `node tools/check.mjs "?autotest&wave=20&target=25"`.
- `node tools/shots.mjs` with no arguments lists its presets (title, hangar, codex, records, briefing, howto, form1, omen, release, draft, shell, core, final, truef, unravel, clear, fail, wave<N>). Custom: `--query "?daily=2026-12-12" --until "<JS condition>" --name x`, or a menu screen with `--ui "dailySel.form = 2; setState('daily')" --settle 900`. PNGs go to `tools/out/shots/` (gitignored).
- `PRISMFALL_HTML=/path/to/copy.html` points both tools at another copy of the game.
- `node tools/watch.mjs [--tier skilled|perfect|average] [--day YYYY-MM-DD]` opens a visible Chrome window where the balance pilot plays the daily live, with sound (throwaway profile; progress is printed in the terminal).

## Skills
- `prismfall-verify`: after edits; picks the level above and reports.
- `prismfall-balance`: tuning passes with the balance suite, capped at three passes.
- `prismfall-release`: commit and push. Only when the user types `/prismfall-release`.

## Ideas backlog
Candidates offered to the user on 2026-12-10, not yet built. Remove an entry when it ships. Balance numbers are bot-pilot numbers.

Balance gaps:
- **Normal-mode late game (skilled pilot).** Target: runs end at waves 50–90. Since 2026-12-11 (`dmgMulFor` +10% a wave past 40), average bot runs that survive wave 40 end at 72–89. Skilled bot runs still end at about 108: they take no damage from second-rotation bosses, so neither `dmgMulFor` nor `BOSS_CYCLE_MUL` reaches them (see docs/balance-report.md). The untried knob is `BOSS_CYCLE_HP` (longer second-rotation fights). Measure with 2 uncapped runs per ship per tier.
- **Every-4th-wave leftovers.** Skilled Weaver fights run about 8 s slow. (Eclipse got `BOSS_HP_ADJ.eclipse` [0.9, 1] on 2026-12-10.)
