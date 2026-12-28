// Mål og treff for alle kastbare gjenstander i Noclip (view3d/ball-carry.js):
// basketkurv, søppelbøtte (papirball), kulebane (skeeball), minigolfhull, snøfelt-mål og vann (mynt, stein, badeball, gummiand).
// Ren logikk (ingen three.js eller lydmotor).
import { TILE, WATER_SURFACE, getTile } from './level.js';
import { OBJECTS } from './objects.js';
import { hoopShapes, throughRim } from './hoops.js';

const LABELS = {
  basketball: 'basketball',
  paperball: 'paper ball',
  beachball: 'beach ball',
  snowball: 'snowball',
  arcball: 'arcade ball',
  coin: 'coin',
  pebble: 'stone',
  golfball: 'golf ball',
  dryduck: 'rubber duck',
  playball: 'play ball',
};

const SNOW_TARGETS = new Set(['snowlamp', 'busshelter', 'snowpine', 'snowpinetall', 'snowpinewide']);

/** Kort engelsk navn til «E – pick up the …»-teksten. */
export function throwLabel(id) {
  return LABELS[id] ?? 'ball';
}

/** Roter lokalt offset (lx, lz) med rot (0..3, der 0 = +z, 1 = -x, 2 = -z, 3 = +x). */
function rotXZ(lx, lz, rot) {
  const r = (rot ?? 0) & 3;
  if (r === 1) return [-lz, lx];
  if (r === 2) return [-lx, -lz];
  if (r === 3) return [lz, -lx];
  return [lx, lz];
}

/** Samler alle treffmål i nivået én gang når rommet lastes. */
export function collectTargets(level, poseOf) {
  const hoops = [], bins = [], skeeballs = [], golfCups = [], snow = [];
  if (!level || !poseOf) return { hoops, bins, skeeballs, golfCups, snow };
  for (const o of level.objects ?? []) {
    const def = OBJECTS[o.id];
    if (!def) continue;
    const p = poseOf(o);
    if (def.hoop) hoops.push(hoopShapes(p).rim);
    else if (o.id === 'trashcan') bins.push({ x: p.x, y: p.y + p.h * 0.88, z: p.z, r: Math.max(0.32, p.w * 0.48) });
    else if (o.id === 'skeeball') {
      const [dx, dz] = rotXZ(0, -0.82, p.rot);
      skeeballs.push({ x: p.x + dx, y: p.y + 1.05, z: p.z + dz, r: 0.44 });
    } else if (o.id === 'golflane' || o.id === 'golfmill') {
      const [dx, dz] = rotXZ(0, -2.34, p.rot);
      golfCups.push({ x: p.x + dx, y: p.y + 0.08, z: p.z + dz, r: 0.24 });
    } else if (SNOW_TARGETS.has(o.id)) {
      snow.push({ x: p.x, y0: p.y, y1: p.y + p.h, z: p.z, r: Math.max(0.35, Math.min(1.6, Math.max(p.w, p.d) * 0.55)) });
    }
  }
  return { hoops, bins, skeeballs, golfCups, snow };
}

/**
 * Sjekker om en kastet gjenstand (id) traff et mål mellom prev og cur.
 * Returnerer null eller { kind, text, sound, count? }.
 */
export function checkThrowHit(id, prev, cur, targets, level) {
  if (!prev || !cur || !targets) return null;
  if (id === 'basketball' && targets.hoops.some((rim) => throughRim(prev, cur, rim))) {
    return { kind: 'hoop', text: 'Swish.', sound: 'rubber', count: true };
  }
  if (id === 'paperball') {
    for (const b of targets.bins) {
      if (prev.y >= b.y - 0.08 && cur.y <= b.y + 0.08 && Math.hypot(cur.x - b.x, cur.z - b.z) < b.r) {
        return { kind: 'bin', text: 'Right in the bin.', sound: 'plastic', count: true };
      }
    }
  }
  if (id === 'arcball') {
    for (const s of targets.skeeballs) {
      if (Math.hypot(cur.x - s.x, cur.z - s.z) < s.r && cur.y >= s.y - 0.2 && cur.y <= s.y + 0.55) {
        const pts = cur.y > s.y + 0.25 ? 100 : cur.y > s.y + 0.08 ? 50 : 20;
        return { kind: 'skeeball', text: `${pts} points.`, sound: 'arcade', count: true };
      }
    }
  }
  if (id === 'golfball') {
    for (const g of targets.golfCups) {
      if (Math.hypot(cur.x - g.x, cur.z - g.z) < g.r && Math.abs(cur.y - g.y) < 0.25) {
        return { kind: 'golf', text: 'Hole in one.', sound: 'golf', count: true };
      }
    }
  }
  if (id === 'snowball') {
    const speed = Math.hypot(cur.x - prev.x, cur.y - prev.y, cur.z - prev.z);
    if (speed > 0.02) {
      for (const t of targets.snow) {
        if (cur.y >= t.y0 && cur.y <= t.y1 && Math.hypot(cur.x - t.x, cur.z - t.z) < t.r + 0.22) {
          return { kind: 'snow', text: 'Thump.', sound: 'snow' };
        }
      }
    }
  }
  if ((id === 'coin' || id === 'pebble' || id === 'dryduck') && level) {
    const inWater = getTile(level, Math.floor(cur.x), Math.floor(cur.z)) === TILE.WATER;
    if (inWater && prev.y >= WATER_SURFACE - 0.02 && cur.y < WATER_SURFACE - 0.02) {
      if (id === 'coin') return { kind: 'water', text: 'Make a wish.', sound: 'plop' };
      if (id === 'pebble') return { kind: 'water', text: 'Plop.', sound: 'plop' };
      return { kind: 'duck', text: 'Squeak.', sound: 'squeak' };
    }
  }
  return null;
}
