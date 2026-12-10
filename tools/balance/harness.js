// Observation-only harness for Prismfall balance runs (see README.md). Every wrapper calls the original unchanged,
// so the game plays exactly as it would without it; the harness only records what happened.
(function () {
  frame = function () {}; // stop the real-time loop; __play steps the sim at a fixed 1/60 s
  const H = window.__H = {
    src: '', hits: [], waves: [], bosses: [], picks: [], errors: [], events: [], forms: [], form: -1, got: {}, releases: 0, relOn: false,
    utilOnlyOffers: 0, shortOffers: 0, offers: 0, cur: null, boss: null, lastWave: -1, phaseSeen: {},
  };
  // --- damage attribution ---
  for (const t of Object.keys(ENEMY_DEFS)) {
    const d = ENEMY_DEFS[t];
    if (d.update && !d.__wrapped) {
      const f = d.update;
      d.update = function (e, dt) { const s = H.src; H.src = t; try { return f.call(this, e, dt); } finally { H.src = s; } };
      d.__wrapped = true;
    }
  }
  const _ub = updateBoss;
  updateBoss = function (e, dt) { const s = H.src; H.src = 'boss:' + e.kind + ':' + (e.atk || 'idle'); try { return _ub(e, dt); } finally { H.src = s; } };
  const _feb = fireEnemyBullet;
  fireEnemyBullet = function (x, y, a, spd, o) { const b = _feb(x, y, a, spd, o); b.src = H.src || 'secondary'; return b; };
  const _hurt = hurtPlayer;
  hurtPlayer = function (dmg, sx, sy, o) {
    let src = null;
    for (const b of G.eBullets) if (b.x === sx && b.y === sy) { src = 'shot:' + (b.src || '?'); break; }
    if (!src && H.src) src = H.src;
    if (!src) for (const e of G.enemies) if (e.x === sx && e.y === sy) { src = 'contact:' + (e.boss ? 'boss:' + e.kind : e.type); break; }
    src = src || 'unknown';
    const d0 = G.dmgTaken, l0 = player.lives;
    const r = _hurt(dmg, sx, sy, o); // o: { noCover } on the daily stage
    const taken = G.dmgTaken - d0;
    if (taken > 0) {
      H.hits.push({ w: G.wave, t: +G.time.toFixed(1), dmg: Math.round(taken), src, hp: Math.ceil(player.hp), max: player.maxHp, wind: player.lives < l0, dead: !player.alive });
      if (H.cur) H.cur.dmg += taken;
      if (H.boss && !H.boss.done) H.boss.dmg += taken;
      if (H.forms.length) H.forms[H.forms.length - 1].dmg += taken;
    }
    return r;
  };
  const _collect = collectPickup; // pickups collected by kind (daily: repair cells, Hull Core, hearts)
  collectPickup = function (q) { if (q.kind !== 'xp') { const k = q.kind + (q.fromKill ? ':kill' : ''); H.got[k] = (H.got[k] || 0) + 1; } return _collect(q); };
  // --- card picks ---
  const PRI = ['storm', 'permafrost', 'shrapnel', 'hivelink', 'bladestorm', 'wind', 'multi', 'dmg', 'rate', 'heavy', 'critm', 'crit', 'freeze', 'blade', 'hp', 'drone', 'missile', 'arc', 'ric', 'explode', 'pierce', 'overcharge', 'speed', 'regen', 'velocity', 'thorns', 'dashcd', 'siphon', 'nova', 'magnet', 'glass', 'odcore', 'odcycle', 'odhull', 'patch', 'bounty'];
  const rank = id => { const i = PRI.indexOf(id); return i < 0 ? 99 : i; };
  window.__autoPick = function (policy) {
    openLevelUp();
    let guard = 0;
    while (G.state === 'levelup' && guard++ < 20) {
      const ids = choices.map(u => u.id);
      H.offers++; if (choices.every(u => u.rar === 'util')) H.utilOnlyOffers++;
      if (choices.length < player.cards) H.shortOffers++;
      const order = ids.map((id, i) => i).sort((a, b) => rank(ids[a]) - rank(ids[b]));
      if (rank(ids[order[0]]) > rank('hp') && G.rerolls > 0 && choices.some(u => UPGRADES.includes(u))) { reroll(); continue; }
      let pickI = order[0];
      if (policy === 'varied' && order.length > 1 && rank(ids[order[1]]) < rank('patch') && Math.random() < 0.3) pickI = order[1];
      if (ids[pickI] === 'patch' || ids[pickI] === 'bounty') pickI = ids.indexOf(player.hp < player.maxHp * 0.6 ? 'patch' : 'bounty');
      // chooseCard ignores input for 320 ms after the screen opens (index.html chooseCard). The headless sim can reach
      // a level-up sooner than 320 ms after page load, so push the open time far into the past rather than to 0.
      const q0 = G.levelQueue;
      levelOpenedAt = -1e9; chooseCard(pickI);
      if (G.levelQueue === q0) { H.errors.push('chooseCard refused at wave ' + G.wave); break; }
      H.picks.push(G.wave + ':' + ids[pickI]);
    }
  };
  // --- metrics ---
  const stacksLeft = () => UPGRADES.reduce((s, u) => s + (u.req ? (has(u.id) ? 0 : 1) : u.max - stacks(u.id)), 0);
  function closeWave() {
    const c = H.cur; if (!c) return;
    c.dur = +(G.time - c.t0).toFixed(1); c.dmg = Math.round(c.dmg);
    c.dealt = Math.round(G.dmgDealt - c.dealt0); c.dps = Math.round(c.dealt / Math.max(1, c.dur));
    c.kills = G.kills - c.k0; delete c.t0; delete c.dealt0; delete c.k0;
    c.lvl = player.level; c.left = stacksLeft(); c.hp = Math.ceil(player.hp); c.max = player.maxHp;
    H.waves.push(c); H.cur = null;
  }
  function closeForm() {
    const F = H.forms[H.forms.length - 1];
    if (F && F.t0 !== undefined) { F.secs = +(G.time - F.t0).toFixed(1); F.dmg = Math.round(F.dmg); delete F.t0; }
  }
  window.__play = function (n, policy) {
    const out = [];
    try {
      for (let i = 0; i < n; i++) {
        __pilot(STEP);
        step(STEP);
        if (G.wave !== H.lastWave) {
          closeWave(); H.lastWave = G.wave;
          H.cur = { w: G.wave, t0: G.time, dmg: 0, dealt0: G.dmgDealt, k0: G.kills, peakE: 0, hpMul: +G.hpMul.toFixed(2) };
          out.push({ ev: 'wave', w: G.wave });
        }
        if (H.cur) H.cur.peakE = Math.max(H.cur.peakE, G.enemies.length);
        if (G.boss && (!H.boss || H.boss.id !== G.boss.id)) {
          H.boss = { id: G.boss.id, kind: G.boss.kind, w: G.wave, t0: G.time, dmg: 0, maxHp: Math.round(G.boss.maxHp), cycle: G.boss.cycle };
          out.push({ ev: 'boss', kind: G.boss.kind });
        }
        if (G.boss && G.boss.phase > (H.phaseSeen[G.boss.id] || 1)) { H.phaseSeen[G.boss.id] = G.boss.phase; out.push({ ev: 'phase', kind: G.boss.kind, p: G.boss.phase }); if (G.boss.phase === 3) return { out, stop: 'p3' }; }
        if (H.boss && !H.boss.done && (!G.boss || G.boss.id !== H.boss.id)) {
          H.boss.done = true; H.boss.secs = +(G.time - H.boss.t0).toFixed(1); H.boss.dmg = Math.round(H.boss.dmg); delete H.boss.t0;
          H.bosses.push(H.boss); out.push({ ev: 'bossdown', kind: H.boss.kind, secs: H.boss.secs, dmg: H.boss.dmg });
        }
        if (G.chimera && G.chimera.form !== H.form) { // daily stage: time and damage per chimera form
          closeForm(); H.form = G.chimera.form;
          const kind = H.form === 4 ? 'true' : G.chimera.D.forms[H.form]; // form V wears every donor in turn
          H.forms.push({ f: H.form, kind, t0: G.time, dmg: 0 }); out.push({ ev: 'form', f: H.form, kind });
        }
        if (G.chimera) { const on = !!(G.boss && G.boss.rel); if (on && !H.relOn) H.releases++; H.relOn = on; }
        if (G.dailyResult) { closeForm(); closeWave(); return { out, stop: 'clear' }; }
        if (!player.alive) { closeForm(); closeWave(); return { out, stop: 'dead' }; }
        if (G.levelQueue > 0) { __autoPick(policy); if (H.errors.length) return { out, stop: 'error' }; }
      }
    } catch (err) { H.errors.push(err.message + ' ' + (err.stack || '').split('\n')[1]); return { out, stop: 'error' }; }
    return { out, stop: null };
  };
  window.__summary = function () {
    const bySrc = {};
    for (const h of H.hits) bySrc[h.src] = (bySrc[h.src] || 0) + h.dmg;
    const c = {}; for (const id of player.upOrder) c[id] = (c[id] || 0) + 1;
    return {
      ship: player.ship.id, wave: G.wave, time: +G.time.toFixed(0), alive: player.alive, level: player.level, kills: G.kills, score: G.score,
      dmgTaken: Math.round(G.dmgTaken), hitsLogged: H.hits.reduce((s, h) => s + h.dmg, 0), bySrc, build: c, picks: H.picks,
      offers: H.offers, utilOnlyOffers: H.utilOnlyOffers, shortOffers: H.shortOffers, waves: H.waves, bosses: H.bosses, lastHits: H.hits.slice(-6), errors: H.errors,
      pilot: window.__pstats, cfg: window.__pilotCfg,
      daily: G.daily ? { key: G.daily.key, forms: G.daily.forms, mutator: G.daily.mutator.id, loadout: G.daily.loadout, arena: G.daily.arena.name,
        perForm: H.forms, releases: H.releases, got: H.got, maxHp: player.maxHp, bounty: G.bounty && G.bounty.list.map(({ id, f, st, n }) => ({ id, f, st, n })), result: G.dailyResult && (({ win, score, grade, time, prog, form, hits }) => ({ win, score, grade, time: +time.toFixed(1), prog: +prog.toFixed(3), form, hits }))(G.dailyResult) } : null,
    };
  };
})();
