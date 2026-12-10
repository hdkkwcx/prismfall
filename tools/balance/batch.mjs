// Prismfall balance batch runner. See README.md.
//   node tools/balance/batch.mjs tools/balance/specs/skilled.json
//   node tools/balance/batch.mjs '{"port":9370,"tag":"X","jobs":[{"ship":"vanguard","cfg":"novice","maxWave":20}]}'
// Each job loads index.html fresh in its own headless Chrome tab, plays one run with pilot.js, records it with
// harness.js, and appends one JSON line to out/<spec.out || results.jsonl>.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const DIR = path.dirname(new URL(import.meta.url).pathname);
const GAME = pathToFileURL(path.resolve(DIR, '../../index.html')).href;
const OUTDIR = process.env.BALANCE_OUT || path.join(DIR, 'out');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

// Pilot skill tiers. None are calibrated against real players: they bracket a range (see README.md).
export const TIERS = {
  perfect: { mode: 'perfect' },
  skilled: { mode: 'human', label: 'skilled', interval: 0.2, latency: 0.15, attend: 12, look: 0.45, aimNoise: 0.06 },
  casual: { mode: 'human', label: 'casual', interval: 0.3, latency: 0.2, attend: 8, look: 0.4, aimNoise: 0.1 },
  average: { mode: 'human', label: 'average', interval: 0.3, latency: 0.22, attend: 8, look: 0.4, aimNoise: 0.1, sloppy: 4, posNoise: 10, dashMiss: 0.3 },
  beginner: { mode: 'human', label: 'beginner', interval: 0.35, latency: 0.26, attend: 6, look: 0.38, aimNoise: 0.12, sloppy: 6, posNoise: 14, dashMiss: 0.4 },
  novice: { mode: 'human', label: 'novice', interval: 0.4, latency: 0.3, attend: 5, look: 0.35, aimNoise: 0.15, sloppy: 8, posNoise: 18, dashMiss: 0.5 },
};
const JOB_DEFAULTS = { ship: 'vanguard', cfg: 'skilled', policy: 'varied', maxWave: 80, maxSim: 3600, shots: false }; // daily jobs: daily: 'YYYY-MM-DD' | true, forms: 'a,b,c,d'

const arg = process.argv[2];
if (!arg) { console.error('usage: node batch.mjs <spec.json | inline JSON>'); process.exit(1); }
const spec = JSON.parse(fs.existsSync(arg) ? fs.readFileSync(arg, 'utf8') : arg);
const jobs = [];
for (const j of spec.jobs) for (let k = 0; k < (j.repeat || 1); k++) {
  const job = { ...JOB_DEFAULTS, ...j };
  if (typeof job.cfg === 'string') { if (!TIERS[job.cfg]) throw new Error('unknown tier ' + job.cfg); job.cfg = TIERS[job.cfg]; }
  jobs.push(job);
}
const SHOTS = path.join(OUTDIR, 'shots'), OUT = path.join(OUTDIR, spec.out || 'results.jsonl'), PROFILE = path.join(OUTDIR, 'prof-' + spec.port);
fs.mkdirSync(SHOTS, { recursive: true });
const log = s => console.log(`[${spec.tag}] ${s}`);
const sleep = ms => new Promise(r => setTimeout(r, ms));

const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${spec.port}`, `--user-data-dir=${PROFILE}`, '--window-size=1600,900',
  '--mute-audio', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', 'about:blank'], { stdio: 'ignore' });
const chromeExit = new Promise(r => chrome.on('exit', r));
let tabs;
for (let i = 0; i < 80; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${spec.port}/json`)).json(); if (tabs.some(t => t.type === 'page')) break; } catch { } await sleep(250); }
const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl);
let seq = 0; const pend = new Map();
ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } };
await new Promise(r => ws.onopen = r);
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++seq; pend.set(i, d => d.error ? rej(new Error(JSON.stringify(d.error))) : res(d.result)); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
};
const shot = async name => {
  await ev(`(() => { ALPHA = 1; render(); drawDebug(60); })()`); await sleep(900); // let CSS screen fades finish
  const r = await send('Page.captureScreenshot', { format: 'png' });
  const f = path.join(SHOTS, name + '.png'); fs.writeFileSync(f, Buffer.from(r.data, 'base64')); return f;
};
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Page.enable');
const PILOT = fs.readFileSync(path.join(DIR, 'pilot.js'), 'utf8'), HARNESS = fs.readFileSync(path.join(DIR, 'harness.js'), 'utf8');

for (const [ji, job] of jobs.entries()) {
  const id = `${spec.tag}-${ji + 1}-${job.ship}-${job.cfg.label || job.cfg.mode}`;
  const t0 = Date.now();
  const dq = job.daily ? (job.daily === true ? '' : `&daily=${job.daily}`) + (job.forms ? `&forms=${job.forms}` : '') : ''; // daily stage jobs
  await send('Page.navigate', { url: `${GAME}?ship=${job.ship}${dq}` });
  for (let i = 0; i < 60; i++) { await sleep(200); try { if (await ev(`typeof G !== 'undefined' && G.state === 'title'`)) break; } catch { } }
  await ev(`window.__pilotCfg = ${JSON.stringify(job.cfg)};`); await ev(PILOT); await ev(HARNESS);
  if (job.daily) await ev(`startRun(false, 'daily')`); else await ev(`document.querySelectorAll('[data-act=play]')[0].click()`);
  let stop = null, harnessErr = null;
  for (;;) {
    let r;
    try { r = await ev(`__play(3600, ${JSON.stringify(job.policy)})`); } catch (e) { harnessErr = e.message; stop = 'harness-error'; break; }
    if (spec.verbose && r.out.some(o => o.ev === 'wave')) {
      log(await ev(`'w' + G.wave + ' ' + fmtTime(G.time) + ' hp ' + Math.ceil(player.hp) + '/' + player.maxHp + ' lvl ' + player.level + ' lives ' + player.lives + ' dmgTaken ' + Math.round(G.dmgTaken) + ' stacksLeft ' + (__H.waves.at(-1)||{}).left + ' lastWave ' + ((__H.waves.at(-1)||{}).dur) + 's'`));
    }
    for (const o of r.out) if (o.ev === 'bossdown') log(`  ${o.kind} down in ${o.secs}s, ${o.dmg} dmg taken`);
    if (r.stop === 'clear') { stop = 'clear'; break; }
    if (r.stop === 'p3' && job.shots) log('  [shot] ' + await shot(`${id}-w${await ev('G.wave')}-p3`));
    if (r.stop === 'dead' || r.stop === 'error') { stop = r.stop; break; }
    const [w, t] = await ev('[G.wave, G.time]');
    if (w >= job.maxWave) { stop = 'cap-wave'; break; }
    if (t >= job.maxSim) { stop = 'cap-time'; break; }
  }
  if (stop === 'dead') {
    if (job.shots) log('  [shot] ' + await shot(`${id}-death-moment`));
    await ev(`(() => { for (let i = 0; i < 140; i++) step(STEP); setState('dead'); })()`);
    if (job.shots) { await sleep(700); log('  [shot] ' + await shot(`${id}-dead-screen`)); }
  }
  let sum;
  try { sum = await ev('__summary()'); } catch (e) { sum = { summaryError: e.message }; }
  Object.assign(sum, { id, tag: spec.tag, stop, harnessErr, wall: Math.round((Date.now() - t0) / 1000), policy: job.policy });
  fs.appendFileSync(OUT, JSON.stringify(sum) + '\n');
  const top = Object.entries(sum.bySrc || {}).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => `${k} ${v}`).join(', ');
  if (sum.daily) { const D = sum.daily, R = D.result || {}; log(`DAILY ${id}: ${D.key} ${D.forms.join('/')} ${D.mutator} -> ${R.win ? 'CLEAR' : 'died form ' + (R.form + 1)} grade ${R.grade} ${R.time}s prog ${R.prog} hits ${R.hits} | ` + D.perForm.map(F => `${F.kind}:${F.secs}s/${F.dmg}`).join(' ')); }
  log(`RUN ${id}: ${stop} at wave ${sum.wave} (${sum.time}s sim, ${sum.wall}s wall) lvl ${sum.level} dmgTaken ${sum.dmgTaken}/logged ${sum.hitsLogged} top: ${top}` + (sum.errors?.length ? ' ERR ' + sum.errors.slice(0, 3).join('|') : '') + (harnessErr ? ' HARNESS ' + harnessErr : ''));
}
ws.close(); chrome.kill(); await chromeExit;
fs.rmSync(PROFILE, { recursive: true, force: true }); // throwaway browser profile
