// My pilot for Prismfall. Each frame it samples 25 move directions, predicts where every
// threat will be over the next ~0.6 s, and steers along the safest line. It dashes (dash = i-frames)
// when no direction is safe. It sets only Input.* (the same fields the keyboard/mouse set).
(function () {
  const HZ = [0.06, 0.13, 0.21, 0.30, 0.42, 0.58];
  const DIRS = [[0, 0]];
  for (let i = 0; i < 24; i++) { const a = i * TAU / 24; DIRS.push([Math.cos(a), Math.sin(a)]); }
  for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + TAU / 16; DIRS.push([Math.cos(a) * 0.45, Math.sin(a) * 0.45]); }
  let orbit = 1, orbitT = 4, lastDir = [0, 0], decT = 0;
  const S = window.__pstats = { dashes: 0, panicDashes: 0 };

  // Bullet position after t seconds (handles curve, accel, Chronarch time-stop).
  function bpos(b, t) {
    let tm = t;
    if (G.tstop > 0) tm = Math.max(0, t - G.tstop);
    if (b.kind === 1) return [b.x, b.y];
    if (b.kind === 3 && !b.released) return [b.x + b.vx * tm * 0.5, b.y + b.vy * tm * 0.5];
    let vx = b.vx, vy = b.vy, f = tm;
    if (b.accel) f = Math.abs(b.accel) < 1e-4 ? tm : (Math.exp(b.accel * tm) - 1) / b.accel;
    if (b.curve) {
      const w = b.curve, s = Math.sin(w * tm), c = 1 - Math.cos(w * tm), k = tm > 0 ? f / tm : 1;
      return [b.x + (vx * s - vy * c) / w * k, b.y + (vx * c + vy * s) / w * k];
    }
    return [b.x + vx * f, b.y + vy * f];
  }

  // Collect non-bullet hazards as primitives: {k:'seg'|'circ'|'axis'|'ring', ..., w: weight}
  function hazards(p) {
    const H = [];
    for (const e of G.enemies) {
      if (e.dead) continue;
      if (e.lead && e.mate && !e.mate.dead && (e.state === 'live' || (e.state === 'tele' && e.st < 0.6)))
        H.push({ k: 'seg', x0: e.x, y0: e.y, x1: e.mate.x, y1: e.mate.y, r: 8, w: 1 });
      if (e.waves) for (const w of e.waves) H.push({ k: 'ring', cx: w.cx, cy: w.cy, r: w.r, sp: 260 * G.bspd, gap: w.gap, wd: 9, w: 1 });
      if (e.type === 'fuse' && e.br) H.push({ k: 'circ', x: e.x, y: e.y, vx: e.vx, vy: e.vy, r: e.br + 6, w: 0.6 });
      if (e.beam) { // Prism: rotating rays (daily stage: cover blocks them, see los)
        const B = e.beam, om = B.on ? B.dir * (B.spd || (e.phase >= 2 ? 0.62 : 0.48)) : B.dir * 0.1;
        for (let i = 0; i < B.n; i++) H.push({ k: 'ray', cx: e.x, cy: e.y, a: B.a + i * TAU / B.n, om, r: 16, w: B.on ? 1.2 : 0.7, los: [e.x, e.y] });
      }
      if (e.lat) for (const L of e.lat) if (L.state === 'tele' || L.state === 'on') H.push({ k: 'axis', vert: L.vert, p: L.p, r: 15, w: 1.2 });
      if (e.ult && Array.isArray(e.ult.th)) for (const T of e.ult.th) if (T.x0 !== undefined) H.push({ k: 'seg', x0: T.x0, y0: T.y0, x1: T.x1, y1: T.y1, r: 16, w: 1 });
      if (e.twin && (e.tether === 'on' || e.tether === 'tele') && e.id < e.twin.id)
        H.push({ k: 'seg', x0: e.x, y0: e.y, x1: e.twin.x, y1: e.twin.y, r: 14, w: e.tether === 'on' ? 1.2 : 0.8 });
      if (e.shards) for (const s of e.shards) H.push({ k: 'circ', x: s.x, y: s.y, vx: 0, vy: 0, r: 26, w: 1 });
      if (e.crosses) for (const c of e.crosses) if (c.t < 1.3) H.push({ k: 'cross', x: c.x, y: c.y, diag: c.diag, r: 18, w: c.t > 0.5 ? 1.2 : 0.8, los: [c.x, c.y] });
      if (e.hands && e.def && e.def.handList) for (const [a, L, wd] of e.def.handList(e.hands, e.phase >= 2))
        H.push({ k: 'seg', x0: e.x, y0: e.y, x1: e.x + Math.cos(a) * L, y1: e.y + Math.sin(a) * L, r: wd + 8, w: e.hands.on ? 1.2 : 0.6, los: [e.x, e.y] });
      if (e.fade > 0 && e.tpx !== undefined) H.push({ k: 'circ', x: e.tpx, y: e.tpy, vx: 0, vy: 0, r: 150, w: 0.9 });
      if (e.tether === 'on' && e.ult && e.cx !== undefined && e.ult.boom === false) H.push({ k: 'circ', x: e.cx, y: e.cy, vx: 0, vy: 0, r: 225, w: 0.5 });
      if (e.hy && e.def.hyperSquares) for (const q of e.def.hyperSquares(e)) // Tesseract HYPER: squares with open corners, sized ahead in time
        H.push({ k: 'sq', cx: q.cx, cy: q.cy, th: q.th, om: q.om, S: q.S, dS: q.dS, r: TESS_LW, w: q.live ? 1.2 : 0.6 });
      if (e.pj) for (const F of e.pj.fl) if (e.atkT >= F.a && e.atkT < F.b + TESS_ON) H.push({ k: 'board', par: F.par, r: 0, w: e.atkT >= F.b ? 1.2 : 0.9 }); // PROJECT
      if (e.ult && e.ult.cells && !e.ult.burst) { // UNFOLD: the live cross and its cells
        const U = e.ult, R = U.reach + 28, w = e.atkT < 1.2 ? 0.9 : 1.2;
        H.push({ k: 'seg', x0: U.cx - R, y0: U.cy, x1: U.cx + R, y1: U.cy, r: TESS_ARM_W, w }, { k: 'seg', x0: U.cx, y0: U.cy - R, x1: U.cx, y1: U.cy + R, r: TESS_ARM_W, w });
      }
    }
    return H;
  }

  function hazardCost(h, x, y, t) {
    if (h.los && G.terrain && G.terrain.length && coverBetween(h.los[0], h.los[1], x, y)) return 0; // daily stage: behind cover
    let d;
    switch (h.k) {
      case 'seg': d = segDist(x, y, h.x0, h.y0, h.x1, h.y1); break;
      case 'circ': d = dist(x, y, h.x + h.vx * t, h.y + h.vy * t); break;
      case 'axis': d = h.vert ? Math.abs(x - h.p) : Math.abs(y - h.p); break;
      case 'ray': { const a = h.a + h.om * t; d = segDist(x, y, h.cx, h.cy, h.cx + Math.cos(a) * 1900, h.cy + Math.sin(a) * 1900); break; }
      case 'sq': d = sqDist(x, y, h.cx, h.cy, h.th + h.om * t, Math.max(0, h.S + h.dS * t), TESS_GAP); break;
      case 'board': { // a checkerboard half: inside a lit cell is a hit; in a dark one, keep off its edges
        if (tessLit(h.par, x, y)) return 60 * h.w;
        const fx = x / TESS_CW % 1, fy = y / TESS_CH % 1; d = Math.min(fx * TESS_CW, (1 - fx) * TESS_CW, fy * TESS_CH, (1 - fy) * TESS_CH); break;
      }
      case 'cross': { const dx = x - h.x, dy = y - h.y; d = h.diag ? Math.min(Math.abs(dx - dy), Math.abs(dx + dy)) / Math.SQRT2 : Math.min(Math.abs(dx), Math.abs(dy)); break; }
      case 'ring': {
        const rr = h.r + h.sp * t, dd = dist(x, y, h.cx, h.cy);
        if (Math.abs(angDiff(h.gap, angTo(h.cx, h.cy, x, y))) < PULSE_GAP * 0.8) return 0;
        d = Math.abs(dd - rr) - h.wd; break;
      }
    }
    const R = h.r + player.r;
    if (d < R) return 60 * h.w;
    if (d < R + 30) return (R + 30 - d) / 30 * 6 * h.w;
    return 0;
  }

  function pickTarget(p) {
    let best = null, bs = -1e9;
    for (const e of G.enemies) {
      if (e.dead || e.ghost || e.summon && e.hp <= 0) continue;
      const d = dist(p.x, p.y, e.x, e.y);
      if (d > 1500) continue;
      let s = -d;
      if (e.boss) s += 250;
      if (/^(sniper|warden|orbiter|pulsar|mender|carrier|linker|bastion)$/.test(e.type)) s += 120;
      if (d < 160) s += 300; // whatever is about to ram me
      if (s > bs) { bs = s; best = e; }
    }
    return best;
  }

  window.__pilot = function (dt) {
    const p = player; if (!p.alive) return;
    const C = window.__pilotCfg || { mode: 'perfect' }, human = C.mode === 'human';
    if ((orbitT -= dt) < 0) { orbitT = rand(2.5, 5); orbit *= -1; }
    if (human) { if ((decT -= dt) > 0) return; decT = C.interval; } // humans re-plan a few times a second and hold inputs in between
    const P = p.s, spd = P.speed, tau = 1 / 14;
    const near = [], R2 = 650 * 650;
    for (const b of G.eBullets) if (dist2(b.x, b.y, p.x, p.y) < R2 && (!human || b.t >= C.latency)) near.push(b); // can't react to just-fired shots
    if (human && near.length > C.attend) { near.sort((a, b) => dist2(a.x, a.y, p.x, p.y) - dist2(b.x, b.y, p.x, p.y)); near.length = C.attend; }
    const HZs = human ? HZ.filter(t => t <= C.look) : HZ;
    // Precompute bullet positions per horizon (humans extrapolate in straight lines)
    const noise = near.map(() => human && C.posNoise ? [(Math.random() * 2 - 1) * C.posNoise, (Math.random() * 2 - 1) * C.posNoise] : [0, 0]); // misjudged positions
    const terr = G.terrain && G.terrain.length > 0;
    const BP = HZs.map(t => near.map((b, i) => {
      if (!(b.life > t || b.kind === 1)) return null;
      const pos = human ? [b.x + b.vx * t + noise[i][0], b.y + b.vy * t + noise[i][1]] : bpos(b, t);
      return terr && b.kind !== 1 && coverBetween(b.x, b.y, pos[0], pos[1]) ? null : pos; // daily stage: cover eats the bullet first
    }));
    // Daily stage: while OMEN charges, head for the nearest spot in a cover shadow (or dash through the pulse as a fallback).
    const om = terr && G.boss && G.boss.om && !G.boss.om.fired ? G.boss : null;
    let goal = null;
    if (om) {
      let bd = 1e9;
      for (const c of G.terrain) {
        if (c.down > 0) continue;
        const [w, h] = coverBox(c), a = angTo(om.x, om.y, c.x, c.y), ext = Math.max(w, h) + p.r + 22;
        for (const da of [0, -0.3, 0.3]) {
          const gx = clamp(c.x + Math.cos(a + da) * ext, 40, ARENA_W - 40), gy = clamp(c.y + Math.sin(a + da) * ext, 40, ARENA_H - 40);
          if (coverAt(gx, gy, p.r) || !coverBetween(om.x, om.y, gx, gy)) continue;
          const d = dist(p.x, p.y, gx, gy); if (d < bd) { bd = d; goal = [gx, gy]; }
        }
      }
    }
    const en = G.enemies.filter(e => !e.dead && !e.ghost && !(e.fade > 0) && dist2(e.x, e.y, p.x, p.y) < 700 * 700);
    const HZD = hazards(p);
    const tgt = pickTarget(p);
    const want = tgt ? Math.min(tgt.boss ? 440 : 290, P.bspeed * P.range * 0.7) : 0;
    let q = null, qd = 380 * 380; // nearest pickup; the daily stage's repair cells and Hull Core are worth a longer trip
    for (const o of G.pickups) {
      if (o.kind === 'cell' && p.hp >= p.maxHp) continue;
      const d = dist2(o.x, o.y, p.x, p.y), lim = o.kind === 'cell' || o.kind === 'core' ? 700 * 700 : 380 * 380;
      if (d < lim && (!q || d < qd)) { qd = d; q = o; }
    }

    let best = null, bc = 1e18, worstFree = 0; const costs = [];
    for (const D of DIRS) {
      const tx = D[0] * spd, ty = D[1] * spd;
      let c = 0;
      for (let h = 0; h < HZs.length; h++) {
        const t = HZs[h], e1 = 1 - Math.exp(-t / tau);
        let x = p.x + p.vx * tau * e1 + tx * (t - tau * e1), y = p.y + p.vy * tau * e1 + ty * (t - tau * e1);
        x = clamp(x, p.r, ARENA_W - p.r); y = clamp(y, p.r, ARENA_H - p.r);
        const tw = 1.25 - t; // nearer = more urgent
        const bp = BP[h];
        for (let i = 0; i < near.length; i++) {
          const pos = bp[i]; if (!pos) continue;
          const b = near[i];
          const rr = (b.kind === 1 ? (b.t > b.arm ? 100 : 20) : b.r + p.r * 0.62) + 3;
          const d = dist(x, y, pos[0], pos[1]);
          if (d < rr) c += 100 * tw;
          else if (d < rr + 26) c += (rr + 26 - d) / 26 * 4 * tw;
        }
        for (const e of en) {
          const ex = e.x + (e.vx + (e.kx || 0) * 0.5) * t, ey = e.y + (e.vy + (e.ky || 0) * 0.5) * t;
          const rr = e.r + p.r * 0.8 + 6, d = dist(x, y, ex, ey);
          if (d < rr) c += 90 * tw;
          else if (d < rr + 70) c += (rr + 70 - d) / 70 * (e.boss ? 8 : 5) * tw;
        }
        for (const hz of HZD) c += hazardCost(hz, x, y, t) * tw;
        if (G.cage && G.cage.trap) { const C = G.cage; if (x < C.x0 + 30 || x > C.x1 - 30 || y < C.y0 + 30 || y > C.y1 - 30) c += 3; }
        if (terr && coverAt(x, y, p.r)) c += 6 * tw; // would run into cover
      }
      // Soft preferences at the end of the short horizon
      const t = 0.5, fx = clamp(p.x + tx * t, 0, ARENA_W), fy = clamp(p.y + ty * t, 0, ARENA_H);
      const m = 220;
      if (fx < m) c += (m - fx) / m * 6; if (fx > ARENA_W - m) c += (fx - ARENA_W + m) / m * 6;
      if (fy < m) c += (m - fy) / m * 6; if (fy > ARENA_H - m) c += (fy - ARENA_H + m) / m * 6;
      if (om) { // OMEN: get into a shadow; nothing else matters as much
        if (goal) c += dist(fx, fy, goal[0], goal[1]) / 100 * 5;
        if (coverBetween(om.x, om.y, fx, fy)) c -= 8;
      }
      if (tgt) {
        const d = dist(fx, fy, tgt.x, tgt.y);
        c += Math.abs(d - want) / want * (om ? 0.6 : 2.2);
        const a = angTo(p.x, p.y, tgt.x, tgt.y); // drift sideways around the target
        c -= (-Math.sin(a) * D[0] + Math.cos(a) * D[1]) * orbit * 0.6;
      } else c += dist(fx, fy, ARENA_W / 2, ARENA_H / 2) / 1200;
      if (q && (q.kind === 'xp' || q.kind === 'core' || p.hp < p.maxHp * 0.95)) { c -= Math.max(0, 1 - dist(fx, fy, q.x, q.y) / Math.sqrt(qd + 1)) * (q.kind === 'cell' || q.kind === 'core' ? 3 : 1.6); }
      c -= (D[0] * lastDir[0] + D[1] * lastDir[1]) * 0.4; // smoothness
      costs.push(c);
      if (c < bc) { bc = c; best = D; }
    }
    if (human && C.sloppy) { const ok = DIRS.filter((D, i) => costs[i] <= bc + C.sloppy); best = ok[Math.floor(Math.random() * ok.length)]; } // satisficing, not optimal
    Input.moveX = best[0]; Input.moveY = best[1]; lastDir = best;

    // Panic dash: the safest line still runs into something in the next ~0.2 s
    if (om && OMEN_T - om.atkT < 0.26 && p.dashCd <= 0 && !coverBetween(om.x, om.y, p.x, p.y) && !(human && C.dashMiss && Math.random() < C.dashMiss)) { Input.dashQueued = true; S.dashes++; S.omenDashes = (S.omenDashes || 0) + 1; }
    else if (p.dashCd <= 0 && p.inv <= 0 && bc > 90 && !(human && C.dashMiss && Math.random() < C.dashMiss)) { Input.dashQueued = true; S.dashes++; S.panicDashes++; }
    else if (p.dashCd <= 0 && P.nova > 0 && tgt && en.filter(e => dist2(e.x, e.y, p.x, p.y) < 150 * 150).length >= 4) { Input.dashQueued = true; S.dashes++; }

    if (tgt) {
      const d = dist(p.x, p.y, tgt.x, tgt.y), tt = d / P.bspeed;
      Input.aimAngle = angTo(p.x, p.y, tgt.x + tgt.vx * tt, tgt.y + tgt.vy * tt) + (human ? (Math.random() * 2 - 1) * C.aimNoise : 0);
      Input.firing = true;
    } else Input.firing = false;
  };
})();
