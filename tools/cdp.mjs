// Minimal headless-Chrome driver over the DevTools protocol, for tools/check.mjs and tools/shots.mjs.
// Node 22+ (built-in WebSocket and fetch), no dependencies. Set CHROME=/path/to/chrome off macOS, and
// PRISMFALL_HTML=/path/to/other.html to point the tools at another copy of the game.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const DIR = path.dirname(new URL(import.meta.url).pathname);
export const ROOT = path.resolve(DIR, '..');
export const HTML = path.resolve(process.env.PRISMFALL_HTML || path.join(ROOT, 'index.html'));
export const GAME = pathToFileURL(HTML).href;
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
export const sleep = ms => new Promise(r => setTimeout(r, ms));

export async function launch({ port = 9300 + Math.floor(Math.random() * 400), width = 1600, height = 900, headless = true } = {}) {
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'prismfall-chrome-')); // throwaway profile: fresh localStorage every run
  // headless: false opens a real, chromeless window with sound (tools/watch.mjs); it still uses the throwaway profile.
  const mode = headless ? ['--headless=new', '--mute-audio', 'about:blank']
    : ['--no-first-run', '--no-default-browser-check', '--autoplay-policy=no-user-gesture-required', '--disable-backgrounding-occluded-windows', '--app=about:blank'];
  const chrome = spawn(CHROME, [`--remote-debugging-port=${port}`, `--user-data-dir=${prof}`, `--window-size=${width},${height}`,
    '--disable-background-timer-throttling', '--disable-renderer-backgrounding', ...mode], { stdio: 'ignore' });
  let failed = null; chrome.on('error', e => { failed = e; });
  const exited = new Promise(r => chrome.on('exit', r));
  let tabs = null;
  for (let i = 0; i < 80 && !failed; i++) {
    try { tabs = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); if (tabs.some(t => t.type === 'page')) break; } catch { }
    await sleep(250);
  }
  const page = tabs && tabs.find(t => t.type === 'page');
  if (!page) {
    try { chrome.kill(); } catch { }
    fs.rmSync(prof, { recursive: true, force: true });
    throw new Error(`could not start headless Chrome (${failed ? failed.message : 'no page on port ' + port}). Set CHROME=/path/to/chrome.`);
  }
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  let seq = 0; const pend = new Map(); const logs = [];
  ws.onmessage = m => {
    const d = JSON.parse(m.data);
    if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); }
    else if (d.method === 'Runtime.exceptionThrown') { const x = d.params.exceptionDetails; logs.push('EXCEPTION ' + (x.exception?.description || x.text).split('\n')[0] + (x.lineNumber !== undefined ? ' @line ' + (x.lineNumber + 1) : '')); }
    else if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') logs.push('console.error ' + d.params.args.map(a => a.value ?? a.description).join(' '));
  };
  await new Promise(r => ws.onopen = r);
  const send = (method, params = {}) => new Promise((res, rej) => { const i = ++seq; pend.set(i, d => d.error ? rej(new Error(JSON.stringify(d.error))) : res(d.result)); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { // evaluate in the page; returns the value, throws the page's exception
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  if (headless) await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  await send('Page.enable'); await send('Runtime.enable');
  const nav = async (query = '', { keepStorage = false } = {}) => { // load the game with a query string and wait until its script has run
    if (!keepStorage) try { await ev('localStorage.clear()'); } catch { } // every load starts like a first visit (no unlocks, bests, attempts)
    logs.length = 0;
    await send('Page.navigate', { url: GAME + query }); await sleep(300);
    for (let i = 0; i < 80; i++) { try { if (await ev(`typeof G !== 'undefined' && typeof startRun === 'function'`)) return; } catch { } await sleep(150); }
    throw new Error('the game did not load (' + (logs[0] || 'no error logged') + ')');
  };
  const shot = async (file, settle = 0) => { // PNG of the page as it is now
    if (settle) await sleep(settle);
    const r = await send('Page.captureScreenshot', { format: 'png' });
    fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, Buffer.from(r.data, 'base64'));
    return file;
  };
  const close = async () => {
    try { ws.close(); } catch { }
    try { chrome.kill(); } catch { }
    await Promise.race([exited, sleep(2000)]);
    fs.rmSync(prof, { recursive: true, force: true });
  };
  return { send, ev, nav, shot, logs, close, exited };
}
