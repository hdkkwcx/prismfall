// Prismfall screenshots in headless Chrome, for checking how a change looks.
//   node tools/shots.mjs briefing omen shell           named presets (list below), PNGs in tools/out/shots/
//   node tools/shots.mjs wave20                         normal mode: start at wave 20, play 20 s
//   node tools/shots.mjs --query "?daily=2026-12-10" --until "G.boss && G.boss.atk === 'omen'" --name my-shot
//   options: --out <dir>   --after <frames>  (sim frames to play once --until is true; default 0)
//            --lang <code>  (ja, zh-Hans, zh-Hant, ko: every shot in that language, saved as <name>-<code>.png)
//            --ui "<js>"  (a menu screen instead: run this in the live page, e.g. "dailySel.form = 2; setState('daily')")   --settle <ms>  (wait before the shot)
// In-game presets play with the balance pilot (tools/balance/pilot.js, perfect tier) in god mode, stepping the sim
// directly, so they're fast and the frame you get is the one the condition picked. Drafts and level-ups auto-pick.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, launch, sleep } from './cdp.mjs';

const DAILY = '?daily=2026-12-10'; // a fixed day, so the same preset shows the same fight every time
const PRESETS = {
  title: { query: '', ui: 'null', settle: 1500 },
  hangar: { query: '', ui: `setState('hangar')`, settle: 900 },
  codex: { query: '', ui: `setState('codex')`, settle: 900 },
  records: { query: '', ui: `setState('records')`, settle: 900 },
  briefing: { query: DAILY, ui: `setState('daily')`, settle: 900 },
  howto: { query: '', ui: `setState('howto')`, settle: 900 },
  form1: { query: DAILY, daily: true, until: `G.chimera && G.boss && G.boss.intro <= 0 && G.time > 12` },
  omen: { query: DAILY, daily: true, until: `G.boss && G.boss.atk === 'omen' && G.boss.atkT > 1.4` },
  release: { query: DAILY, daily: true, until: `G.boss && G.boss.atk === 'release' && G.boss.atkT > 0.35` },
  draft: { query: DAILY, daily: true, until: `G.levelQueue > 0`, keepDrafts: true, then: `openLevelUp()`, settle: 700 },
  shell: { query: DAILY, daily: true, until: `G.chimera && G.chimera.form === 2`, after: 40 },
  core: { query: DAILY, daily: true, until: `G.chimera && G.chimera.form === 2 && G.boss.intro <= 0 && G.boss.hp < G.boss.maxHp * 0.8` },
  final: { query: DAILY, daily: true, until: `G.chimera && G.chimera.form === 3 && G.boss.intro <= 0 && G.boss.atk === 'ultimate'` },
  truef: { query: DAILY, daily: true, until: `G.chimera && G.chimera.form === 4 && !G.chimera.unravel && G.chimera.hops >= 1 && G.boss.intro <= 0 && G.boss.atk && G.boss.atkT > 0.8` },
  unravel: { query: DAILY, daily: true, until: `G.chimera && G.chimera.unravel && G.boss.intro <= 0 && G.boss.atk === 'ultimate' && G.boss.atkT > 0.8` },
  // God mode stops the daily saving its records, so these two hand the last moments back to normal rules: the result
  // screen then shows a real best, attempt count and streak. (Invulnerability frames keep the clear from becoming a death.)
  clear: { query: DAILY, daily: true, until: `G.chimera && G.chimera.form === 4 && G.boss.intro <= 0 && G.boss.hp < G.boss.maxHp * 0.2`,
    then: `G.god = false; player.inv = 1e9`, until2: `G.state === 'dead'`, settle: 900 },
  fail: { query: DAILY, daily: true, until: `G.time > 30 && player.hp === player.maxHp`,
    then: `G.god = false; player.hp = 4; player.inv = player.dashT = 0; hurtPlayer(8, player.x - 10, player.y, { noCover: true })`, until2: `G.state === 'dead'`, settle: 900 },
};

const argv = process.argv.slice(2), opt = {}, names = [];
for (let i = 0; i < argv.length; i++) { if (argv[i].startsWith('--')) opt[argv[i].slice(2)] = argv[++i]; else names.push(argv[i]); }
const OUT = path.resolve(opt.out || path.join(ROOT, 'tools/out/shots'));
const jobs = names.map(n => {
  const w = /^wave(\d+)$/.exec(n);
  if (w) return [n, { query: `?wave=${w[1]}`, normal: true, until: `G.time > 20` }];
  if (!PRESETS[n]) { console.error(`unknown preset "${n}". Presets: ${Object.keys(PRESETS).join(', ')}, wave<N>`); process.exit(2); }
  return [n, PRESETS[n]];
});
if (opt.until || opt.query !== undefined || opt.ui) jobs.push([opt.name || 'custom', { query: opt.query || '', daily: /daily=/.test(opt.query || ''), normal: !/daily=/.test(opt.query || ''), until: opt.until || 'G.time > 10', after: +opt.after || 0, ui: opt.ui, settle: +opt.settle || 0 }]);
const LANG = opt.lang ? '&lang=' + opt.lang : '', SUFFIX = opt.lang ? '-' + opt.lang : '';
if (!jobs.length) { console.error(`usage: node tools/shots.mjs <preset...> | --query "?..." --until "<expr>" [--name x]\npresets: ${Object.keys(PRESETS).join(', ')}, wave<N>`); process.exit(2); }

const PILOT = fs.readFileSync(path.join(ROOT, 'tools/balance/pilot.js'), 'utf8');
const C = await launch();
let bad = 0;
try {
  for (const [name, P] of jobs) {
    await C.nav(P.query + (LANG && !P.query ? '?' + LANG.slice(1) : LANG));
    if (P.ui !== undefined) { // a menu screen: let the real loop and the CSS transitions run
      await sleep(600); await C.ev(P.ui);
      console.log(await C.shot(path.join(OUT, name + SUFFIX + '.png'), P.settle || 600)); continue;
    }
    await C.ev(`window.__pilotCfg = { mode: 'perfect' }`); await C.ev(PILOT);
    // Stop the real-time loop (as the balance harness does) and step the sim ourselves; auto-pick queued drafts/level-ups.
    await C.ev(`frame = function () {}; startRun(false, ${P.daily ? `'daily'` : `'normal'`}); G.god = true;
      window.__run = (n, cond, keep) => { for (let i = 0; i < n; i++) {
        if (G.state === 'levelup' && !keep) { levelOpenedAt = 0; chooseCard(0); continue; } // a card screen the stopped loop opened (practice queues drafts at the start)
        if (G.state === 'playing' || G.state === 'dying') { __pilot(STEP); step(STEP); } else if (G.state === 'dead') return cond();
        if (G.state === 'dying') { G.deathTimer -= STEP; if (G.deathTimer <= 0) setState('dead'); } // as frameBody does in real time
        if (G.levelQueue > 0 && !keep) { G.levelQueue--; applyUpgrade(rollChoices(player.cards, draftRng())[0]); draftTaken(); }
        if (cond()) return true;
      } return false; };`);
    let hit = false;
    for (let k = 0; k < 180 && !hit; k++) hit = await C.ev(`__run(300, () => (${P.until}), ${!!P.keepDrafts})`); // up to 900 s of sim
    if (!hit) { bad++; console.log(`${name}: "${P.until}" never became true within 900 s of sim`); continue; }
    if (P.after) await C.ev(`__run(${P.after}, () => false)`);
    if (P.then) await C.ev(P.then);
    if (P.until2) { hit = false; for (let k = 0; k < 60 && !hit; k++) hit = await C.ev(`__run(300, () => (${P.until2}))`); }
    if (P.until2 && !hit) { bad++; console.log(`${name}: "${P.until2}" never became true`); continue; }
    await C.ev('ALPHA = 1; render()');
    console.log(await C.shot(path.join(OUT, name + SUFFIX + '.png'), P.settle || 80));
  }
  for (const l of C.logs) console.log('  page: ' + l);
} finally { await C.close(); }
process.exit(bad ? 1 : 0);
