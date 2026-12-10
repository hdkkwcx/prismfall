// Watch the balance pilot (tools/balance/pilot.js) play the Daily Challenge live, in a visible Chrome window with sound.
//   node tools/watch.mjs                         today's daily, skilled pilot
//   node tools/watch.mjs --tier perfect --day 2026-12-11
// It's a real run (no god mode): the pilot can lose. Chrome runs on a throwaway profile, so nothing touches your own
// bests or streak. Drafts stay on screen for a moment before the pilot picks. Close the window or press Ctrl+C to stop.
// Nothing in index.html changes; the hooks below are injected over CDP.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, launch, sleep } from './cdp.mjs';
import { TIERS } from './balance/tiers.mjs';

const argv = process.argv.slice(2), opt = {};
for (let i = 0; i < argv.length; i++) if (argv[i].startsWith('--')) opt[argv[i].slice(2)] = argv[++i];
const tier = opt.tier || 'skilled', day = opt.day || '';
if (!TIERS[tier]) { console.error(`unknown tier "${tier}". Tiers: ${Object.keys(TIERS).join(', ')}`); process.exit(2); }
if (day && !/^\d{4}-\d{2}-\d{2}$/.test(day)) { console.error('--day wants YYYY-MM-DD'); process.exit(2); }

const PILOT = fs.readFileSync(path.join(ROOT, 'tools/balance/pilot.js'), 'utf8');
const HOOKS = `(function () {
  // The pilot sets Input.* itself; the real keyboard/mouse poll would overwrite what it holds between decisions.
  pollInput = function () {};
  const _step = step;
  step = function (dt) { if (G.state === 'playing' && !G.attract && player.alive) __pilot(dt); _step(dt); };
  // Keep playing when the window loses focus (blur / hidden auto-pause); Esc and P still pause.
  const _setState = setState;
  setState = function (s) { if (s === 'paused' && !document.hasFocus()) return; _setState(s); };
  // Drafts: leave the cards up for a moment, highlight the pick, then take it. Ranking mirrors tools/balance/harness.js.
  const PRI = ['storm', 'permafrost', 'shrapnel', 'hivelink', 'bladestorm', 'wind', 'multi', 'dmg', 'rate', 'heavy', 'critm', 'crit', 'freeze', 'blade', 'hp', 'drone', 'missile', 'arc', 'ric', 'explode', 'pierce', 'overcharge', 'speed', 'regen', 'velocity', 'thorns', 'dashcd', 'siphon', 'nova', 'magnet', 'glass', 'odcore', 'odcycle', 'odhull', 'patch', 'bounty'];
  const rank = id => { const i = PRI.indexOf(id); return i < 0 ? 99 : i; };
  const pickIndex = () => {
    const ids = choices.map(u => u.id), order = ids.map((_, i) => i).sort((a, b) => rank(ids[a]) - rank(ids[b]));
    let i = order[0];
    if (ids[i] === 'patch' || ids[i] === 'bounty') { const j = ids.indexOf(player.hp < player.maxHp * 0.6 ? 'patch' : 'bounty'); if (j >= 0) i = j; }
    return i;
  };
  window.__picks = [];
  const _open = openLevelUp;
  openLevelUp = function () {
    _open();
    if (G.attract) return;
    const tok = window.__pickTok = {}, live = () => window.__pickTok === tok && G.state === 'levelup';
    setTimeout(() => {
      if (!live()) return;
      const i = pickIndex(), el = document.querySelectorAll('#cards .card')[i];
      if (el) el.classList.add('focus');
      setTimeout(() => { if (!live()) return; window.__picks.push(choices[i].name); levelOpenedAt = -1e9; chooseCard(i); }, 550);
    }, 1400);
  };
})();`;
const STATUS = `({ st: G.state, daily: G.mode === 'daily', form: G.chimera ? G.chimera.form : -1, unravel: !!(G.chimera && G.chimera.unravel),
  aspect: G.boss && BOSS_DEFS[G.boss.kind] ? BOSS_DEFS[G.boss.kind].name : '', prog: G.chimera ? chimeraProg() : 0,
  hp: Math.ceil(player.hp), maxHp: player.maxHp, t: G.chimera ? G.time - G.chimera.t0 : 0, hits: G.hits, drafts: G.draftN,
  picks: window.__picks.splice(0), res: G.dailyResult })`;

const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const C = await launch({ headless: false, width: 1600, height: 900 });
let closed = false; C.exited.then(() => { closed = true; });
const quit = async code => { await C.close(); process.exit(code); };
process.on('SIGINT', () => quit(0));

try {
  await C.nav(day ? `?daily=${day}` : '');
  await C.ev(`window.__pilotCfg = ${JSON.stringify(TIERS[tier])};`); await C.ev(PILOT); await C.ev(HOOKS);
  await C.ev(`setState('daily')`); // the briefing: today's forms, mutator and loadout
  const D = await C.ev(`(() => { const D = makeDaily(todayKey()); return { key: D.key, name: D.name, forms: D.forms.map(k => BOSS_DEFS[k].name), mut: D.mutator.name }; })()`);
  console.log(`Daily ${D.key} · ${D.name} · forms ${D.forms.join(' → ')} → TRUE FORM · mutator ${D.mut}`);
  console.log(`Pilot: ${tier} (bot, not a person). Don't minimise the window (that stops the game); covering it or switching apps is fine.`);
  await sleep(4500);
  await C.ev(`startRun(false, 'daily')`);
  console.log('LAUNCH');

  let form = -2, unravel = false, beat = 0, low = false, seen = new Set();
  while (!closed) {
    const S = await C.ev(STATUS);
    for (const n of S.picks) console.log(`  draft ${S.drafts}: ${n}`);
    if (S.form !== form && S.form >= 0) { form = S.form; console.log(`${mmss(S.t)}  FORM ${['I', 'II', 'III', 'IV', 'V'][form]}${form === 4 ? ' · TRUE FORM' : ' · ' + S.aspect}  · hull ${S.hp}/${S.maxHp} · hits ${S.hits}`); }
    if (form === 4 && S.aspect && !seen.has(S.aspect)) { seen.add(S.aspect); console.log(`${mmss(S.t)}    aspect: ${S.aspect}`); }
    if (S.unravel && !unravel) { unravel = true; console.log(`${mmss(S.t)}  UNRAVEL (true form under 35%)`); }
    if (S.st === 'playing' && S.hp <= S.maxHp * 0.25 && !low) { low = true; console.log(`${mmss(S.t)}  low hull: ${S.hp}/${S.maxHp}`); }
    if (S.hp > S.maxHp * 0.5) low = false;
    if (S.st === 'playing' && S.t - beat >= 30) { beat = S.t; console.log(`${mmss(S.t)}  … chimera ${(S.prog * 100).toFixed(0)}% down · hull ${S.hp}/${S.maxHp} · hits ${S.hits}`); }
    if (S.st === 'dead' && S.res) {
      const R = S.res;
      console.log(R.win ? `CLEAR · grade ${R.grade} · score ${R.score} · time ${mmss(R.time)} · hits ${R.hits}`
        : `DOWN in form ${['I', 'II', 'III', 'IV', 'V'][Math.max(0, R.form)]} · grade ${R.grade} · ${(R.prog * 100).toFixed(0)}% of the chimera · ${mmss(R.time)}`);
      break;
    }
    await sleep(500);
  }
  for (const l of C.logs) console.log('  page: ' + l);
  if (!closed) { console.log('Close the window (or Ctrl+C) to finish.'); await C.exited; }
  await quit(0);
} catch (e) {
  if (closed) { console.log('window closed'); await quit(0); }
  console.error(e.message); for (const l of C.logs) console.error('  page: ' + l);
  await quit(1);
}
