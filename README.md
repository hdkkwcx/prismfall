# PRISMFALL

A neon roguelite arena shooter in a **single HTML file**. Every pixel and every sound is generated in code. There are no image or audio assets, no libraries and no build step.

### ▶ [Play it now: hdkkwcx.github.io/prismfall](https://hdkkwcx.github.io/prismfall/)

![The Prism boss firing a rainbow spiral](docs/boss.jpg)

## How to play

Survive escalating waves in a glowing arena. Destroyed enemies drop **shards**, and on each level-up you pick one of three **augments** to stack into a build. A **boss** arrives every 5th wave.

| Action | Keyboard & mouse | Gamepad | Touch |
|---|---|---|---|
| Move | `WASD` / arrow keys | Left stick | Left thumb |
| Aim & fire | Mouse, hold left click (`F` toggles auto-fire) | Right stick | Right thumb |
| Dash (brief invulnerability) | `Space` / `Shift` / right click | A / bumpers | Dash button |
| Pick augment / reroll | `1` `2` `3` / `R` | D-pad + A / X | Tap a card |
| Pause / mute | `Esc` or `P` / `M` | Start | — |

Glowing lines and pulsing markers are warnings, so dash through the danger. Gold **synergy** augments unlock when you own the right pair of augments.

## What's inside

- **8 enemy types:**
  - Drifter: chases you
  - Swarmling: rushes in flocks
  - Lancer: telegraphs a line, then dashes along it
  - Sniper: aims a laser sight before firing
  - Splitter: breaks into smaller copies
  - Warden: carries a breakable shield, so flank it or shoot the shield down
  - Mine-layer: drops proximity mines
  - Orbiter: circles you and fires bullet rings

  Each type can also spawn as an elite.
- **3 multi-phase bosses**, each getting stronger every time the cycle repeats:
  - **The Prism:** rotating beam sweeps and rainbow spirals.
  - **Hive Mother:** spawns broods, charges and bounces off the walls.
  - **Eclipse:** a gravity well pulls you in, it fires rings of bullets with one gap, and it teleports.
- **26 augments and 5 synergies:** multishot, pierce, ricochet, chain lightning, homing missiles, orbiting blades, drones, a damaging dash shockwave, freezing, explosive rounds, overcharge, a revive, and more.
- **Rendering:** Canvas 2D with additive blending, pre-baked glow sprites, a cheap two-step bloom pass, a background grid that ripples when things explode, enemies shattering into their edges, hit-stop and slow motion.
- **Audio:** WebAudio sound effects synthesized from oscillators and noise. A generative synthwave soundtrack (bass, drums, pads, lead arpeggios) runs on a look-ahead scheduler and gets more intense as the fight heats up.
- **Engine:** a fixed 60 Hz simulation with interpolated rendering, a spatial hash for collisions, object pools, and a particle budget that adapts to frame rate.

![Title screen with the self-playing demo behind it](docs/title.jpg)

## Run locally

Open `index.html` in any modern browser. Settings and your best score are saved in `localStorage`.

## Developer flags

Add these to the URL as query parameters:

| Flag | Effect |
|---|---|
| `?debug` | FPS and entity counters. Hotkeys: `G` god mode, `L` level up, `N` skip wave, `K` kill boss |
| `?wave=N` | Start at wave N |
| `?god` | Invulnerable run |
| `?autotest` | A bot plays itself through the waves headlessly and prints `AUTOTEST PASS/FAIL` with stats. Extra options: `&target=N` (wave to reach), `&stop=N` (freeze at wave N for screenshots), `&cards`, `&audio`, `&build=all` |
| `?bench` | Real-time bot play that records per-frame CPU cost in `window.__bench` |

## License

[MIT](LICENSE)
