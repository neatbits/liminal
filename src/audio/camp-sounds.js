// Lydene i leiren i Noclip (view3d/noclip-camp.js): fyrstikken som strykes og tenner lykta, sekken som pakkes (duk som rasler og en glidelås)
// og et tungt sukk når man er trøtt. Suset fra lykta er en plassert lyd (audio/placed-sources.js). Syntetisert.
import { make, decay, noise } from './buffers.js';

/** Fyrstikken: et kort skrap mot esken, et lite smell når den tar fyr, og suset fra flammen som blusser opp. */
function matchBuffer(ctx) {
  let hp = 0, lp = 0, prev = 0;
  return make(ctx, 1.4, (t) => {
    const n = noise();
    hp = n - prev;
    prev = n;
    lp += 0.06 * (n - lp);
    const scrape = t < 0.16 ? hp * (0.5 + 0.5 * Math.sin((t / 0.16) * Math.PI)) * (0.7 + 0.3 * Math.sin(t * 900)) : 0;
    const pop = t >= 0.17 ? hp * decay(t - 0.17, 0.01) * 2 : 0;
    const flare = t >= 0.18 ? lp * 3 * Math.min(1, (t - 0.18) / 0.08) * decay(t - 0.26, 0.5) : 0;
    return scrape * 0.8 + pop + flare;
  }, 0.6);
}

/** Pakking: duk som rasler i rykk, så en lang glidelås (et tett, stigende tikk). */
function packBuffer(ctx) {
  let prev = 0, lp = 0;
  const rustle = [0.05, 0.22, 0.38, 0.5, 0.71, 0.86];
  return make(ctx, 2.2, (t) => {
    const n = noise();
    const hp = n - prev;
    prev = n;
    lp += 0.3 * (hp - lp);
    let s = 0;
    for (const b of rustle) s += lp * decay(t - b, 0.06) * (t >= b ? 1 : 0);
    if (t > 1.15 && t < 1.95) { // glidelåsen
      const k = (t - 1.15) / 0.8;
      const rate = 70 + k * 60;
      s += hp * (Math.sin(2 * Math.PI * rate * t) > 0.6 ? 1 : 0.15) * 0.9;
    }
    return s;
  }, 0.5);
}

/** Et tungt sukk: pust inn (stigende sus) og ut (lengre, mørkere). */
function sighBuffer(ctx) {
  let lp = 0;
  return make(ctx, 2.6, (t) => {
    lp += (t < 0.9 ? 0.08 : 0.04) * (noise() - lp);
    const inn = t < 0.9 ? Math.max(0, Math.sin((t / 0.9) * Math.PI)) ** 2 * 0.5 : 0;
    const out = t >= 0.95 && t < 2.55 ? Math.max(0, Math.sin(((t - 0.95) / 1.6) * Math.PI)) ** 1.5 : 0;
    return lp * (inn + out);
  }, 0.35);
}

const MAKE = { match: matchBuffer, pack: packBuffer, sigh: sighBuffer };

/** Spiller lyden name ('match', 'pack', 'sigh') med styrken gain. */
export function campSound(engine, name, gain = 0.5) {
  if (!engine?.ctx || !engine.graph) return;
  const key = `camp_${name}`;
  engine[key] ??= MAKE[name](engine.ctx);
  engine._oneShot(engine[key], gain, 0.96 + Math.random() * 0.08);
}
