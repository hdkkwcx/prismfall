# PRISMFALL

**English** · [日本語](README.ja.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [한국어](README.ko.md)

A neon roguelite arena shooter in a **single HTML file**. Every pixel and every sound is generated in code. There are no image or audio assets, no libraries and no build step.

### ▶ [Play it now: hdkkwcx.github.io/prismfall](https://hdkkwcx.github.io/prismfall/)

![The Prism boss firing a rainbow spiral](docs/boss.jpg)

## How to play

Survive escalating waves in a glowing arena. Destroyed enemies drop **shards**, and on each level-up you pick one of three **augments** to stack into a build. A **boss** arrives every 4th wave. The first three waves are a short warm-up: enemies arrive quickly and the breaks are short, so you reach the first boss in under a minute. New enemy types keep arriving until wave 21, and enemies keep hitting harder for as long as you survive.

| Action | Keyboard & mouse | Gamepad | Touch |
|---|---|---|---|
| Move | `WASD` / arrow keys | Left stick | Left thumb |
| Aim & fire | Mouse, hold left click (`F` toggles auto-fire) | Right stick | Right thumb |
| Dash (brief invulnerability) | `Space` / `Shift` / right click | A / bumpers | Dash button |
| Pick augment / reroll | `1` `2` `3` / `R` | D-pad + A / X | Tap a card |
| Pause / mute | `Esc` or `P` / `M` | Start | — |

Glowing lines and pulsing markers are warnings, so dash through the danger. Gold **synergy** augments unlock when you own the right pair of augments.

The game is in **English, Japanese (日本語), Simplified Chinese (简体中文), Traditional Chinese (繁體中文) and Korean (한국어)**. It starts in your browser's language and falls back to English. To switch, use **Settings → Language**, or the 🌐 button at the top right of the title screen.

The **Codex** on the title screen (`C`, or X on a gamepad) lists every enemy and boss you've met, with a live preview, your kill count and a tip for each. Bosses also show your fastest kill. The ones you haven't met yet stay hidden. Practice runs, the title demo and developer flags don't count toward it.

**Records** on the title screen (`R`, or Back/View on a gamepad) keeps your lifetime stats: runs, time played, best wave and score, enemies and bosses destroyed, damage dealt, best combo, daily clears and best streak, your favourite ship and augment, and each ship's runs and best wave. It also holds **30 achievements** in bronze, silver and gold across survival, combat, bosses, the fleet and the Daily Challenge, each with its progress and the date you earned it. A badge pops up in the corner the moment you earn it and is listed on the results screen. Badges are just for show and don't unlock anything. Daily runs add to your runs, time and daily badges; kill, wave and boss totals come from normal runs. Progress you made before Records existed counts too.

## Ships

Pick your ship in the **Hangar** (title screen, death screen, or `H`). New ships unlock through milestones, and your progress is saved in the browser.

![The Hangar with all seven ships unlocked](docs/hangar.jpg)

| Ship | Unlock | Playstyle |
|---|---|---|
| **Vanguard** | Available from the start | Balanced all-rounder with a sturdy 120 HP hull |
| **Wasp** | Reach wave 10 | Fast and fragile with a small hitbox. **Hit & Run:** +60% fire rate for 1.2 s after every dash |
| **Bulwark** | Defeat Hive Mother | 160 HP, slow. **Plating:** takes 20% less damage. Starts with a Halo Blade |
| **Tempest** | Destroy 2,500 enemies in total | **Static Dash:** every dash fires chain lightning. Starts with Arc Conductor |
| **Hydra** | Reach wave 20 | **Scattergun:** 3 heavy pellets in a tight cone; Split Shot packs it denser. Short range |
| **Aurora** | Defeat Seraph | **Prism Core:** level-ups offer 4 augments, +1 reroll, +10% damage, rainbow rounds |
| **Reflex** | Defeat Mirage | **Mirror Shield:** a glass arc on the nose sends up to 5 enemy bullets back at the nearest enemy (+50% damage). It recharges over time and dashing restores it. Light hull |

## Daily Challenge

A one-boss stage that changes every day, under **Daily Challenge** on the title screen. Everything about it comes from the date, so every attempt that day (and every player) faces the same fight. A briefing shows the day's boss, mutator, loadout and arena before you launch.

- **The chimera.** Four of the ten bosses, drawn and ordered by the day, stitched into one buffed boss with **three health bars**. Forms I and II are its **SHELL** and forms III and IV its **CORE**; a notch on each bar marks the next form. Each form fights with its donor boss's attacks, faster than the original, with shorter breaks between attacks. Form IV uses the donor's final-form ultimate. When a form breaks, its leftovers and escorts vanish and the next form rises.
- **True form.** Breaking form IV reveals form V, the **TRUE FORM**, with a bar of its own. It wears the day's four donor bodies in turn: after every two attacks it glitches into the next one (named above it), clearing its bullets while it changes. Under 35% of its HP (the notch on the bar) it starts **UNRAVELLING**: from the next switch on, each body comes in at its final form and opens with its ultimate. The true form brings no escort.
- **Escorts.** Each form brings two regular enemy types themed to its donor, such as Linkers and Snipers for the Weaver, Mine-layers and Fuses for the Leviathan, or Wardens and Seekers for the Seraph. Every few attacks the chimera stops to **RELEASE** them: 2 in form I, up to 4 in form IV, and from form III one is an elite. It stops releasing while enough of them are alive. The briefing lists each form's escort.
- **Repairs.** Every broken form spills three **repair cells** (12% hull each) toward you. They blink out after 15 s, so go and get them. Shattering the SHELL also leaves a gold **Hull Core** that adds 20 max HP for the rest of the fight. Escorts sometimes drop a repair cell when you kill them, tougher ones and elites more often (up to 3 per form, even on No Mercy).
- **OMEN.** The chimera's own attack. Every few attacks it charges for two seconds ("TAKE COVER") and then pulses across the whole arena. Only cover or a dash saves you.
- **Cover.** The arena (one of four seeded layouts) is dotted with glass pylons, walls and blocks. They stop enemy bullets, beams and blasts, but not your shots, and a shadow behind each piece shows where the boss can't reach you. Cover cracks as it takes hits, shatters, and grows back about 9 s later. Charging bosses smash straight through it.
- **Skills.** You fly your Hangar ship with a seeded loadout of 10 augments. There's no XP: instead, each time a form breaks you draft three times in a row, picking 1 of 3 seeded augments each time (12 drafts in all, 1 reroll).
- **Mutator.** One rule change a day, such as *Overclock* (the chimera attacks 15% faster), *Glass Day*, *Fortified* cover, *Quicksilver* dashes, *Second Sun* (OMEN every 3rd attack instead of every 5th) or *No Mercy* (no repair cells; the Hull Core still drops). The harder ones raise your score and the helpful ones lower it.
- **Bounties.** Three side goals a day, a star each, listed on the briefing and ticked off live under your dash meter. **Feats**, such as *SWIFT* (break a given form inside a time limit), *UNTOUCHED* (break a given form without taking a hit) or *EXTERMINATOR* (destroy 40 enemies), count the moment you do them, even if you go down later. **Vows**, such as *SHELTERED* (no OMEN hits), *IRON HULL* (never below half hull) or *GROUNDED* (no dash in the true form), are earned only by a clear that kept them. Stars stay earned for the day and don't change your score.
- **Archive and practice.** On the briefing, the ◀ ▶ arrows (or `←` `→`) step back through the last 30 days, so you can replay a day you missed. Pick a form chip (or press `1`–`5`) to start at that form. You begin with the drafts from the breaks you skipped and, past the SHELL, the Hull Core. Past days and later starts are **practice**: they never change your bests, stars, attempts or streak, and a run that starts past form I shows no score or grade.
- **Grades.** A clear is graded **S**, **A** or **B** on damage taken and time (an S needs a clear under 4:15); a failed run is **C**, **D** or **F** by how far you got. Your best score and grade per day, your bounty stars, your attempts, and your streak of consecutive days cleared are saved in the browser. Attempts are unlimited, and daily runs don't count toward ship unlocks.
- **Splits and sharing.** Under the chimera's bars, a split timer shows how long you've spent in the current form next to your best time for that form today. It turns red once you're behind. For a moment after each break it shows the form you just broke, gold if you beat your best and red if you didn't. The results screen lists each broken form's time against your earlier best. **Copy result** (or `C`) copies a short text card with the day, grade, time, stars, a square per form and each form's time, ready to paste. Practice runs compare against your bests but never change them, and have no card.

## What's inside

- **16 enemy types.** The first eight appear over the opening waves:
  - Drifter: chases you
  - Swarmling: rushes in flocks
  - Lancer: telegraphs a line, then dashes along it
  - Sniper: aims a laser sight before firing
  - Splitter: breaks into smaller copies
  - Warden: carries a breakable shield, so flank it or shoot the shield down
  - Mine-layer: drops proximity mines
  - Orbiter: circles you and fires bullet rings

  Eight more arrive one at a time, on every non-boss wave from 11 to 21. A wave that introduces a type announces it as a *new contact* and opens with it:
  - Fuse (wave 11): rushes in, lights up and detonates in a burst of bullets. Shoot it first and its blast hits the enemies around it instead, so Fuses chain-react
  - Mender (wave 13): hangs back and heals the most damaged enemy near it with a beam. Kill it first
  - Phantom (wave 14): turns intangible, reappears at a marked spot near you, fires a fan of shots, then fades out again. Hit it while it's solid
  - Seeker (wave 15): launches homing rockets that you can shoot down or dash past
  - Carrier (wave 17): a slow hull with a hangar of darts. When it dies, its darts power down
  - Linker (wave 18): spawns as a pair joined by a laser that sweeps around a point near you. Kill either one to cut the beam
  - Pulsar (wave 19): releases expanding shockwave rings, each with one gap. Get to the gap or dash through
  - Bastion (wave 21): puts bubbles on nearby enemies. Each bubble soaks a few hits, however hard they hit, and destroying the Bastion pops them all

  Each type can also spawn as an elite. The ranged newcomers close in once a wave stops spawning, so a wave never ends in a chase.
- **10 three-phase bosses**, one every 4th wave. Each one enrages into **phase II** at 50% health and transforms into its **final form** at 25%: it gets faster and deadlier, and opens with a signature ultimate that it repeats every third attack. Each phase change sends out a shockwave that destroys every smaller enemy (they still drop their shards), and the boss is shielded until it attacks again: your shots spark off it. After wave 40 all ten rotate, getting stronger each cycle:
  - **The Prism** (wave 4): rotating beam sweeps and rainbow spirals. It has less health the first time you meet it. Final form: *Total Refraction*, six sweeping rainbow beams while a spiral pours out.
  - **Hive Mother** (wave 8): spawns broods, charges and bounces off the walls. Its aim locks just before each charge (the warning box turns solid), so sidestep at the last moment. Final form: *Frenzy*, a burst of brood and then three back-to-back charges that leave exploding spit behind.
  - **Eclipse** (wave 12): a gravity well pulls you in, it fires rings of bullets with one gap, and it teleports. Final form: *Event Horizon*, a black hole that drags you in while an accretion disk of bullets spirals down into it.
  - **The Weaver** (wave 16): laser lattices across the whole arena, orbiting webs of bullets, laser-sighted needle volleys. Final form: *Cat's Cradle*, wall-to-wall laser threads that scissor across the arena.
  - **Binary** (wave 20): twin stars sharing one health bar. The laser tether between them sweeps the arena, and in phase II they collapse into a supernova. Final form: *Merger*, the stars spiral together, shedding waves of bullets, and detonate in a kilonova.
  - **Seraph** (wave 24): rotating halo shields you shoot through the gaps of, cross-shaped strikes aimed at you, and homing feathers. In phase II the halo shatters into orbiting blades. Final form: *Final Judgement*, a chain of eight crosses hunts you while the blades shed feathers.
  - **Leviathan** (wave 28): a serpent with an armoured body, so aim for the head. It coils around you and fires inward, burrows under the grid and erupts beneath you, and fires broadsides from its flanks. In phase II it sheds its tail and lays mines. Final form: the tail grows back, and in *Ouroboros* it bites it and rolls at you as a spinning wheel that sprays spiral arms.
  - **Chronarch** (wave 32): clock hands sweep the arena while the minute hand ticks forward. **Time stop** freezes every bullet and builds a cage around you, so find the gap before time resumes. Echoes of your own ship fire from where you just were. In phase II, time rewinds. Final form: *Paradox*, the hands grow to span the arena, then time stops for the bullets but not for the hands.
  - **Mirage** (wave 36): a giant copy of your own ship. It mirrors your position and fires your weapon back at you, splits into decoys (only one is real), and raises a mirror that reflects your shots, so flank it. Final form: *Hall of Mirrors*, a glass box drops around you (get out before it closes). Its reflections fire from every wall, and bullets bounce off the glass.
  - **Tesseract** (wave 40): a hypercube turning through the fourth dimension. It fires squares of bullets that grow without losing their shape. It lights the floor up as a checkerboard and half of it flares, so stand on the dark squares. Then it turns inside out: one huge square closes in while another grows out. Their corners are open, so ride a diagonal through them. Cover doesn't stop the floor or the squares. In phase II it slips through space before it fires, and the other half of the board flares next. Final form: *Unfold*, eight cells burst out into a cross centred on you, fire from every arm and fold back into the middle, so get off the cross.
- **26 augments and 5 synergies:** multishot, pierce, ricochet, chain lightning, homing missiles, orbiting blades, drones, a damaging dash shockwave, freezing, explosive rounds, overcharge, a revive, and more. Once the pool runs dry, **Overdrive** cards (damage, fire rate, hull) stack without limit, so every level-up still counts.
- **Rendering:** Canvas 2D with additive blending, pre-baked glow sprites, a cheap two-step bloom pass, a background grid that ripples when things explode, enemies shattering into their edges, hit-stop and slow motion.
- **Audio:** WebAudio sound effects synthesized from oscillators and noise. A generative synthwave soundtrack (bass, drums, pads, lead arpeggios) runs on a look-ahead scheduler and gets more intense as the fight heats up.
- **Engine:** a fixed 60 Hz simulation with interpolated rendering, a spatial hash for collisions, object pools, and a particle budget that adapts to frame rate.

![Title screen with the self-playing demo behind it](docs/title.jpg)

## Run locally

Open `index.html` in any modern browser. Settings, your best score, ship unlocks, the Codex and your Records are saved in `localStorage`.

To check a change, run `node tools/check.mjs` (Node 22+ and Google Chrome): a syntax check plus headless self-play runs of the waves and of the Daily Challenge. Add `all` to also test every chimera rotation. `node tools/shots.mjs <preset>` saves screenshots of a given moment to `tools/out/shots/`. Add `--lang ja` (or another code) to take them in that language.

## Developer flags

Add these to the URL as query parameters. Runs that use `?debug`, `?god`, `?wave`, `?autotest` or `?bench` don't count toward ship unlocks, the Codex or Records.

| Flag | Effect |
|---|---|
| `?debug` | FPS and entity counters. Hotkeys: `G` god mode, `L` level up, `N` skip wave, `K` kill boss |
| `?wave=N` | Start at wave N |
| `?god` | Invulnerable run |
| `?ship=<id>` | Fly a specific ship (`vanguard`, `wasp`, `bulwark`, `tempest`, `hydra`, `aurora`, `reflex`) |
| `?unlockall` | Every ship selectable for this visit (not saved) |
| `?autotest` | A bot plays itself through the waves headlessly and prints `AUTOTEST PASS/FAIL` with stats. Extra options: `&target=N` (wave to reach), `&stop=N` (freeze at wave N for screenshots), `&cards`, `&audio`, `&build=all`, `&daily` (play the daily stage until the chimera dies, checking that nothing from a broken form or a switched true-form aspect lingers) |
| `?daily=YYYY-MM-DD` | Play another day's Daily Challenge |
| `?from=N` | Start the Daily Challenge at form N (1–5), as the briefing's practice picker does. A practice run: not saved to your daily records |
| `?forms=a,b,c,d` | Force the chimera's four forms (boss ids: `prism`, `hive`, `eclipse`, `weaver`, `binary`, `seraph`, `leviathan`, `chronarch`, `mirage`, `tesseract`). Not saved to your daily records |
| `?bench` | Real-time bot play that records per-frame CPU cost in `window.__bench` |
| `?lang=<code>` | Show the game in a language for this visit, without saving it (`en`, `ja`, `zh-Hans`, `zh-Hant`, `ko`). With `?autotest`, any text that falls back to English fails the run |

## License

[MIT](LICENSE)
