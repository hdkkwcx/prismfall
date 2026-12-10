# PRISMFALL

A neon roguelite arena shooter in a **single HTML file**. Every pixel and every sound is generated in code. There are no image or audio assets, no libraries and no build step.

### ▶ [Play it now: hdkkwcx.github.io/prismfall](https://hdkkwcx.github.io/prismfall/)

![The Prism boss firing a rainbow spiral](docs/boss.jpg)

## How to play

Survive escalating waves in a glowing arena. Destroyed enemies drop **shards**, and on each level-up you pick one of three **augments** to stack into a build. A **boss** arrives every 5th wave. The first four waves are a short warm-up: enemies arrive quickly and the breaks are short, so you reach the first boss in about a minute. New enemy types keep arriving until wave 18, and enemies keep hitting harder for as long as you survive.

| Action | Keyboard & mouse | Gamepad | Touch |
|---|---|---|---|
| Move | `WASD` / arrow keys | Left stick | Left thumb |
| Aim & fire | Mouse, hold left click (`F` toggles auto-fire) | Right stick | Right thumb |
| Dash (brief invulnerability) | `Space` / `Shift` / right click | A / bumpers | Dash button |
| Pick augment / reroll | `1` `2` `3` / `R` | D-pad + A / X | Tap a card |
| Pause / mute | `Esc` or `P` / `M` | Start | — |

Glowing lines and pulsing markers are warnings, so dash through the danger. Gold **synergy** augments unlock when you own the right pair of augments.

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

  Eight more arrive one at a time, on every non-boss wave from 9 to 18. A wave that introduces a type announces it as a *new contact* and opens with it:
  - Fuse (wave 9): rushes in, lights up and detonates in a burst of bullets. Shoot it first and its blast hits the enemies around it instead, so Fuses chain-react
  - Mender (wave 11): hangs back and heals the most damaged enemy near it with a beam. Kill it first
  - Phantom (wave 12): turns intangible, reappears at a marked spot near you, fires a fan of shots, then fades out again. Hit it while it's solid
  - Seeker (wave 13): launches homing rockets that you can shoot down or dash past
  - Carrier (wave 14): a slow hull with a hangar of darts. When it dies, its darts power down
  - Linker (wave 16): spawns as a pair joined by a laser that sweeps around a point near you. Kill either one to cut the beam
  - Pulsar (wave 17): releases expanding shockwave rings, each with one gap. Get to the gap or dash through
  - Bastion (wave 18): puts bubbles on nearby enemies. Each bubble soaks a few hits, however hard they hit, and destroying the Bastion pops them all

  Each type can also spawn as an elite. The ranged newcomers close in once a wave stops spawning, so a wave never ends in a chase.
- **9 three-phase bosses**, one every 5th wave. Each one enrages into **phase II** at 50% health and transforms into its **final form** at 25%: it gets faster and deadlier, and opens with a signature ultimate that it repeats every third attack. After wave 45 all nine rotate, getting stronger each cycle:
  - **The Prism** (wave 5): rotating beam sweeps and rainbow spirals. It has less health the first time you meet it. Final form: *Total Refraction*, six sweeping rainbow beams while a spiral pours out.
  - **Hive Mother** (wave 10): spawns broods, charges and bounces off the walls. Its aim locks just before each charge (the warning box turns solid), so sidestep at the last moment. Final form: *Frenzy*, a burst of brood and then three back-to-back charges that leave exploding spit behind.
  - **Eclipse** (wave 15): a gravity well pulls you in, it fires rings of bullets with one gap, and it teleports. Final form: *Event Horizon*, a black hole that drags you in while an accretion disk of bullets spirals down into it.
  - **The Weaver** (wave 20): laser lattices across the whole arena, orbiting webs of bullets, laser-sighted needle volleys. Final form: *Cat's Cradle*, wall-to-wall laser threads that scissor across the arena.
  - **Binary** (wave 25): twin stars sharing one health bar. The laser tether between them sweeps the arena, and in phase II they collapse into a supernova. Final form: *Merger*, the stars spiral together, shedding waves of bullets, and detonate in a kilonova.
  - **Seraph** (wave 30): rotating halo shields you shoot through the gaps of, cross-shaped strikes aimed at you, and homing feathers. In phase II the halo shatters into orbiting blades. Final form: *Final Judgement*, a chain of eight crosses hunts you while the blades shed feathers.
  - **Leviathan** (wave 35): a serpent with an armoured body, so aim for the head. It coils around you and fires inward, burrows under the grid and erupts beneath you, and fires broadsides from its flanks. In phase II it sheds its tail and lays mines. Final form: the tail grows back, and in *Ouroboros* it bites it and rolls at you as a spinning wheel that sprays spiral arms.
  - **Chronarch** (wave 40): clock hands sweep the arena while the minute hand ticks forward. **Time stop** freezes every bullet and builds a cage around you, so find the gap before time resumes. Echoes of your own ship fire from where you just were. In phase II, time rewinds. Final form: *Paradox*, the hands grow to span the arena, then time stops for the bullets but not for the hands.
  - **Mirage** (wave 45): a giant copy of your own ship. It mirrors your position and fires your weapon back at you, splits into decoys (only one is real), and raises a mirror that reflects your shots, so flank it. Final form: *Hall of Mirrors*, a glass box drops around you (get out before it closes). Its reflections fire from every wall, and bullets bounce off the glass.
- **26 augments and 5 synergies:** multishot, pierce, ricochet, chain lightning, homing missiles, orbiting blades, drones, a damaging dash shockwave, freezing, explosive rounds, overcharge, a revive, and more. Once the pool runs dry, **Overdrive** cards (damage, fire rate, hull) stack without limit, so every level-up still counts.
- **Rendering:** Canvas 2D with additive blending, pre-baked glow sprites, a cheap two-step bloom pass, a background grid that ripples when things explode, enemies shattering into their edges, hit-stop and slow motion.
- **Audio:** WebAudio sound effects synthesized from oscillators and noise. A generative synthwave soundtrack (bass, drums, pads, lead arpeggios) runs on a look-ahead scheduler and gets more intense as the fight heats up.
- **Engine:** a fixed 60 Hz simulation with interpolated rendering, a spatial hash for collisions, object pools, and a particle budget that adapts to frame rate.

![Title screen with the self-playing demo behind it](docs/title.jpg)

## Run locally

Open `index.html` in any modern browser. Settings, your best score, and ship unlocks are saved in `localStorage`.

## Developer flags

Add these to the URL as query parameters. Runs that use `?debug`, `?god`, `?wave`, `?autotest` or `?bench` don't count toward ship unlocks.

| Flag | Effect |
|---|---|
| `?debug` | FPS and entity counters. Hotkeys: `G` god mode, `L` level up, `N` skip wave, `K` kill boss |
| `?wave=N` | Start at wave N |
| `?god` | Invulnerable run |
| `?ship=<id>` | Fly a specific ship (`vanguard`, `wasp`, `bulwark`, `tempest`, `hydra`, `aurora`, `reflex`) |
| `?unlockall` | Every ship selectable for this visit (not saved) |
| `?autotest` | A bot plays itself through the waves headlessly and prints `AUTOTEST PASS/FAIL` with stats. Extra options: `&target=N` (wave to reach), `&stop=N` (freeze at wave N for screenshots), `&cards`, `&audio`, `&build=all` |
| `?bench` | Real-time bot play that records per-frame CPU cost in `window.__bench` |

## License

[MIT](LICENSE)
