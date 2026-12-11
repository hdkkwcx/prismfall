// Prismfall checks: a syntax check of index.html's script, then autotests in headless Chrome.
//   node tools/check.mjs              quick (default): syntax, normal autotest to wave 11, today's Daily Challenge
//   node tools/check.mjs daily        syntax, today's daily, and the chimera with each of the 10 boss rotations as its forms
//   node tools/check.mjs all          quick + the 10 rotations
//   node tools/check.mjs syntax       syntax only (no browser)
//   node tools/check.mjs "?autotest&wave=20&target=25" ...   your own autotest queries (see README "Developer flags")
// Add -v to print each autotest's full result line. Exits 1 on a syntax error, a FAIL or a page exception.
import fs from 'node:fs';
import vm from 'node:vm';
import { HTML, launch, sleep } from './cdp.mjs';

const args = process.argv.slice(2), verbose = args.includes('-v');
const words = args.filter(a => a !== '-v'), preset = words.find(a => !a.startsWith('?')) || (words.length ? null : 'quick');
const custom = words.filter(a => a.startsWith('?'));
const PRESETS = ['quick', 'daily', 'all', 'syntax'];
if (preset && !PRESETS.includes(preset)) { console.error(`unknown preset "${preset}" (${PRESETS.join(', ')}, or autotest queries starting with ?)`); process.exit(2); }

// 1. Syntax: compile (not run) the inline script, with line numbers as they are in index.html.
const html = fs.readFileSync(HTML, 'utf8'), open = html.indexOf('<script>'), end = html.lastIndexOf('</script>');
if (open < 0 || end < open) { console.error('no <script> block found in ' + HTML); process.exit(1); }
const lineOffset = html.slice(0, open).split('\n').length - 1;
try { new vm.Script(html.slice(open + 8, end), { filename: 'index.html', lineOffset }); }
catch (e) { console.log('SYNTAX FAIL  ' + e.stack.split('\n').slice(0, 4).join('\n  ')); process.exit(1); }
console.log(`syntax OK    ${html.split('\n').length} lines`);
if (preset === 'syntax') process.exit(0);

// 2. Autotests.
const t0 = Date.now(), C = await launch();
let failed = 0;
try {
  const queries = [...custom];
  if (preset === 'quick' || preset === 'all') queries.push('?autotest&target=11', '?autotest&daily');
  if (preset === 'daily') queries.push('?autotest&daily');
  if (preset === 'daily' || preset === 'all') {
    await C.nav(''); const order = await C.ev('BOSS_ORDER');
    order.forEach((_, k) => queries.push(`?autotest&daily=2026-01-${String(k + 1).padStart(2, '0')}&forms=${[0, 1, 2, 3].map(i => order[(k + i) % order.length]).join(',')}`));
  }
  for (const q of queries) {
    const s0 = Date.now(); let title = '';
    await C.nav(q);
    while (Date.now() - s0 < 240e3) { // the autotest steps far faster than real time; even a slow daily takes ~10 s
      await sleep(400);
      try { title = await C.ev('document.title'); } catch (e) { title = 'EVAL ' + e.message; }
      if (title.startsWith('AUTOTEST')) break;
    }
    const ok = /^AUTOTEST PASS/.test(title) && !C.logs.some(l => l.startsWith('EXCEPTION'));
    if (!ok) failed++;
    const kv = Object.fromEntries([...title.matchAll(/(\w+)=(\S+)/g)].map(m => [m[1], m[2]]));
    const status = title.startsWith('AUTOTEST') ? title.split(' ')[1] : 'NO RESULT (timed out)';
    const brief = kv.daily
      ? `forms=${kv.forms} mut=${kv.mut} formT=${kv.formT} releases=${kv.releases} hops=${kv.hops} result=${kv.result || '-'}`
      : `wave=${kv.wave} bosses=${kv.bosses} lvl=${kv.lvl}`;
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${q.padEnd(64)} ${status !== 'PASS' ? status + ' ' : ''}t=${kv.t || '?'} ${brief}  (${((Date.now() - s0) / 1000).toFixed(0)}s)`);
    if (verbose || !ok) console.log('      ' + title);
    const err = title.indexOf(' ERR='); if (err >= 0 && !verbose && ok) console.log('      ' + title.slice(err + 1));
    for (const l of C.logs) console.log('      ' + l);
  }
} finally { await C.close(); }
console.log(`${failed ? failed + ' FAILED' : 'all passed'}  (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
process.exit(failed ? 1 : 0);
