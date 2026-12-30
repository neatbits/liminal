// Det runde i betongbyen (world/flight-city-mesh.js): trommene (de runde tårnene, vanntankene, kjøletårnene) og skallene – et
// kjøletårn man står inne i (gen/city-cooling.js): et dreid skall etter en profil, med flater både utenpå og innenfor, uten lokk, og
// med hull der gangbroene går gjennom.
import { CONCRETE_DRUM } from './flight-city-landmarks.js';
import { ROOFS } from './flight-city-roofs.js';

const SEGMENTS = 28; // rundt en tromme
const SHELL_SEGMENTS = 72; // rundt et skall man ser innenfra

/** En tromme: [x, z, r, y0, y1, tank]; ground: gatene (trommene som står der, måler høyden derfra). */
export function addDrum(out, [x, z, r, y0, y1, tank], id, ground) {
  const key = [id, 0, tank === CONCRETE_DRUM ? 8 : tank === ROOFS.TANK ? 6 : 3]; // 8: massiv betongtromme (kjøletårn), 6: vanntank
  const size = [r, y1 - y0, r];
  const base = tank === ROOFS.TANK || tank === CONCRETE_DRUM ? y0 : ground;
  const ring = (y, up) => Array.from({ length: SEGMENTS + 1 }, (_, k) => {
    const a = (k / SEGMENTS) * Math.PI * 2;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const n = up ? [0, 1, 0] : [c, 0, s];
    return out.vertex([x + c * r, y, z + s * r], n, [c * r, y - base, s * r], size, key);
  });
  const [lo, hi] = [ring(y0, false), ring(y1, false)];
  for (let k = 0; k < SEGMENTS; k++) out.quad(lo[k], hi[k], hi[k + 1], lo[k + 1]);
  const top = ring(y1, true);
  const mid = out.vertex([x, y1, z], [0, 1, 0], [0, y1 - base, 0], size, key);
  for (let k = 0; k < SEGMENTS; k++) out.index.push(mid, top[k + 1], top[k]);
}

/** Vinkelen a ligger i [a0, a1] (radianer, også når spennet går over ±π)? */
export function inArc(a, [a0, a1]) {
  const t = (v) => ((v % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  const [u, u0, u1] = [t(a), t(a0), t(a1)];
  return u0 <= u1 ? u >= u0 && u <= u1 : u >= u0 || u <= u1;
}

/**
 * Profilen med hullenes over- og underkant lagt inn som egne ringer (radiusen der regnes ut langs profilen), så et bånd mellom to
 * ringer enten er helt i et hull eller helt utenfor. profile: [[y, r], …] nedenfra.
 */
export function shellRings(profile, holes = []) {
  const ys = new Set(profile.map(([y]) => y));
  for (const [, , y0, y1] of holes) for (const y of [y0, y1]) if (y > profile[0][0] && y < profile.at(-1)[0]) ys.add(y);
  const radius = (y) => {
    const i = profile.findIndex(([py]) => py >= y);
    if (i <= 0) return profile[Math.max(0, i)][1];
    const [[ya, ra], [yb, rb]] = [profile[i - 1], profile[i]];
    return ra + ((y - ya) / (yb - ya)) * (rb - ra);
  };
  return [...ys].sort((a, b) => a - b).map((y) => [y, radius(y)]);
}

/** Skallet { x, z, profile, holes: [[a0, a1, y0, y1]] }: utsiden og innsiden, og ingenting der et hull er. */
export function addLathe(out, { x, z, profile, holes = [] }, id) {
  const key = [id, 0, 8];
  const rings = shellRings(profile, holes);
  const base = rings[0][0];
  const size = [Math.max(...rings.map(([, r]) => r)), rings.at(-1)[0] - base, 0];
  size[2] = size[0];
  const ring = (y, r, sign) => Array.from({ length: SHELL_SEGMENTS + 1 }, (_, k) => {
    const a = (k / SHELL_SEGMENTS) * Math.PI * 2;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    return out.vertex([x + c * r, y, z + s * r], [sign * c, 0, sign * s], [c * r, y - base, s * r], size, key);
  });
  for (let i = 0; i + 1 < rings.length; i++) {
    const [[ya, ra], [yb, rb]] = [rings[i], rings[i + 1]];
    const shut = (k) => holes.some((h) => yb > h[2] && ya < h[3] && inArc(((k + 0.5) / SHELL_SEGMENTS) * Math.PI * 2, h));
    const [lo, hi, li, hn] = [ring(ya, ra, 1), ring(yb, rb, 1), ring(ya, ra - 0.01, -1), ring(yb, rb - 0.01, -1)];
    for (let k = 0; k < SHELL_SEGMENTS; k++) {
      if (shut(k)) continue;
      out.quad(lo[k], hi[k], hi[k + 1], lo[k + 1]); // utsiden
      out.quad(li[k + 1], hn[k + 1], hn[k], li[k]); // innsiden
    }
  }
}
