// Små lyder når man tar i noe i Noclip: et brev som foldes ut og legges bort (view3d/letters.js) og bryteren på radioen
// (view3d/noclip-events.js). Låste dører bruker lyden fra kassettjakten (audio/tape-hum.js lockedDoor). Syntetisert (buffers.js).
import { make, decay, noise } from './buffers.js';
import { shutterBuffer } from './effects.js';

/** Papir: tørt rasl i små rykk (lyst, høypassert støy), og når det foldes ut, et lite knepp når arket retter seg ut. */
export function paperBuffer(ctx, open) {
  const len = open ? 0.45 : 0.3;
  const bursts = Array.from({ length: open ? 7 : 4 }, (_, k) => k * (len / (open ? 8 : 5)) + Math.random() * 0.02);
  let prev = 0;
  return make(ctx, len + 0.1, (t) => {
    const n = noise();
    const hp = n - prev;
    prev = n;
    let s = 0;
    for (const b of bursts) s += hp * decay(t - b, 0.018) * (t >= b ? 0.6 + 0.4 * Math.random() : 0);
    if (open && t >= len - 0.05) s += hp * decay(t - len + 0.05, 0.004) * 1.5; // arket retter seg ut
    return s;
  }, open ? 0.5 : 0.4);
}

/** Et brev tas ned og foldes ut (open), eller legges bort. */
export function paperRustle(engine, open) {
  if (!engine.ctx || !engine.graph) return;
  const key = open ? 'paperOpenSound' : 'paperCloseSound';
  engine[key] ??= paperBuffer(engine.ctx, open);
  engine._oneShot(engine[key], 0.55, 0.92 + Math.random() * 0.16);
}

/** Bryteren på en radio: et fastere, dypere klikk enn lommelykten (samme mekaniske klikk, lavere). */
export function switchClick(engine, on) {
  if (!engine.ctx || !engine.graph) return;
  engine.switchClickSound ??= shutterBuffer(engine.ctx);
  engine._oneShot(engine.switchClickSound, 0.4, on ? 1.15 : 0.95);
}

/** Diskret mekanisk klikkelyd når man løfter eller senker kikkerten. */
export function binoClick(engine, open) {
  if (!engine?.enabled || !engine.playing || !engine.ctx || !engine.master) return;
  const ctx = engine.ctx, now = ctx.currentTime;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(open ? 320 : 230, now);
  osc.frequency.exponentialRampToValueAtTime(open ? 140 : 95, now + 0.035);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(0.05, now + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.042);
  osc.connect(g).connect(engine.master);
  osc.start(now);
  osc.stop(now + 0.05);
}

/** Rolig 1,8 s «pusterom» ved ankomst til de største landemerkene i Noclip. */
export function landmarkBreath(engine) {
  if (!engine?.enabled || !engine.playing || !engine.ctx || !engine.master || !engine.brown) return;
  const ctx = engine.ctx, now = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = engine.brown;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(210, now);
  lp.frequency.linearRampToValueAtTime(340, now + 0.7);
  lp.frequency.linearRampToValueAtTime(150, now + 1.8);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(0.042, now + 0.65);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 1.9);
  src.connect(lp).connect(g).connect(engine.master);
  src.start(now);
  src.stop(now + 2.0);
}
