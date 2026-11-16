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
