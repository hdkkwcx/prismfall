// Pilot skill tiers for pilot.js (window.__pilotCfg). Shared by batch.mjs and tools/watch.mjs.
// None are calibrated against real players: they bracket a range (see README.md).
export const TIERS = {
  perfect: { mode: 'perfect' },
  skilled: { mode: 'human', label: 'skilled', interval: 0.2, latency: 0.15, attend: 12, look: 0.45, aimNoise: 0.06 },
  casual: { mode: 'human', label: 'casual', interval: 0.3, latency: 0.2, attend: 8, look: 0.4, aimNoise: 0.1 },
  average: { mode: 'human', label: 'average', interval: 0.3, latency: 0.22, attend: 8, look: 0.4, aimNoise: 0.1, sloppy: 4, posNoise: 10, dashMiss: 0.3 },
  beginner: { mode: 'human', label: 'beginner', interval: 0.35, latency: 0.26, attend: 6, look: 0.38, aimNoise: 0.12, sloppy: 6, posNoise: 14, dashMiss: 0.4 },
  novice: { mode: 'human', label: 'novice', interval: 0.4, latency: 0.3, attend: 5, look: 0.35, aimNoise: 0.15, sloppy: 8, posNoise: 18, dashMiss: 0.5 },
};
