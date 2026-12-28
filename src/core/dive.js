// Fri dykking i dype bassenger: konstanter, dykkbare steder, nedsenkede undervannstak og hinttekst. Ren logikk.
import { WATER_SURFACE } from './level.js';
import { depthAt } from './heights.js';
import { inWater } from './corners.js';
import { getTheme } from './themes.js';

export const DIVE = Object.freeze({
  MIN_DEPTH: 1.7,      // m: bassenger minst så dype lar deg dykke under vann
  BODY: 0.72,          // m: kroppshøyde når man svømmer horisontalt under vann
  EYE_OFFSET: 0.42,    // m: øynene over bunnen av svømmekroppen
  HEAD_CLEAR: 0.28,    // m: klaring over øynene opp til nedsenkede tak/buer
  FLOOR_CLEAR: 0.45,   // m: minste øyehøyde over bassengbunnen
  SUBMERGE_EYE: -0.34, // m: øyehøyde like under vannflaten (WATER_SURFACE = -0.12)
  SURFACE_EYE: 0.18,   // m: vanlig svømmehøyde i overflaten (WATER_SURFACE + SWIM_EYE)
  SPEED: 1.75,         // m/s: svømmefart under vann
  RUN: 2.45,           // m/s: svømmefart med Shift
  VERT: 1.45,          // m/s: opp/ned med Space / C
});

/** Høyden på et nedsenket undervannstak/bue i ruten (cx, cz) (under WATER_SURFACE), eller null. */
export function diveCeilingAt(level, cx, cz) {
  const list = level?.diveCeilings;
  if (!list?.length) return null;
  for (const b of list) {
    if (cx >= b.x0 && cx <= b.x1 && cz >= b.z0 && cz <= b.z1) return b.y;
  }
  return null;
}

/** Kan man dykke her (dypt vann, ikke ballbinge, i vannet)? */
export function canDiveAt(level, x, z, floorY) {
  if (!level || floorY >= WATER_SURFACE) return false;
  if (getTheme(level.theme).pit === 'balls') return false;
  if (!inWater(level, x, z)) return false;
  return depthAt(level, Math.floor(x), Math.floor(z)) >= DIVE.MIN_DEPTH;
}

/** Er vannflaten åpen rett over (x, z) (ikke under et nedsenket tak)? */
export function canSurfaceAt(level, x, z) {
  return diveCeilingAt(level, Math.floor(x), Math.floor(z)) === null;
}

/** Diskret hint nederst når man svømmer i dypt vann eller dykker. */
export function divePrompt(walker, level, touch = false) {
  if (!level) return null;
  if (walker.diving) {
    return touch ? 'Look up to surface' : 'Space – surface · C – deeper';
  }
  if (canDiveAt(level, walker.x, walker.z, walker.floorY)) {
    return touch ? 'Look down & move to dive' : 'C – dive';
  }
  return null;
}
