// Tingene de fysiske hendelsene i Noclip rører (gen/noclip-kinetic-place.js): lagt der man går, så hendelsen faktisk skjer.
import { describe, expect, it } from 'vitest';
import { KINETIC_PLAN, pickKineticTargets } from '../src/gen/noclip-kinetic.js';
import { makeZone, SEAM } from '../src/gen/zones.js';
import { SEAM_KINDS } from '../src/gen/seam-kinds.js';
import { poser, OBJECTS } from '../src/core/objects.js';
import { TILE } from '../src/core/level.js';
import { blocked, open, stepOk } from '../src/gen/zone-paths.js';

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/** Hovedveien gjennom området til fots, fra gangen inn til gangen ut. */
function route(zone) {
  const { level } = zone;
  const { w, h } = level;
  const stop = blocked(level);
  const inMid = Math.floor(((SEAM_KINDS[zone.seams?.inn]?.rows ?? 3) - 1) / 2);
  const outMid = Math.floor(((SEAM_KINDS[zone.seams?.out]?.rows ?? 3) - 1) / 2);
  const start = (zone.entry + inMid) * w + SEAM.S;
  const goal = (zone.exit + outMid) * w + w - SEAM.S - 1;
  const prev = new Int32Array(w * h).fill(-2);
  const rails = new Map();
  prev[start] = -1;
  const queue = [start];
  for (let k = 0; k < queue.length; k++) {
    const i = queue[k];
    if (i === goal) {
      const path = [];
      for (let j = i; j !== -1; j = prev[j]) path.push(j);
      return path.reverse();
    }
    const [cx, cz] = [i % w, Math.floor(i / w)];
    for (const [dx, dz] of DIRS) {
      const [nx, nz] = [cx + dx, cz + dz];
      const j = nz * w + nx;
      if (nx < 0 || nz < 0 || nx >= w || nz >= h || prev[j] !== -2 || !open(level, nx, nz, stop) || !stepOk(level, rails, cx, cz, dx, dz)) continue;
      prev[j] = i;
      queue.push(j);
    }
  }
  return null;
}

const PLANNED = Object.keys(KINETIC_PLAN).map(Number);

describe('tingene til de fysiske hendelsene i Noclip (gen/noclip-kinetic-place.js)', () => {
  it('på alle nivåene i planen skjer hendelsen når man går hovedveien, med tingene lagt ut til den', { timeout: 180000 }, () => {
    for (const depth of PLANNED) {
      const zone = makeZone({ index: depth - 1, letter: depth - 1 });
      const { level } = zone;
      const spec = KINETIC_PLAN[depth];
      const path = route(zone);
      expect(path, `nivå ${depth}: ingen vei`).not.toBeNull();
      const pose = poser(level);
      const used = new Set();
      for (const [k, s] of [spec, spec.secondary].filter(Boolean).entries()) {
        let hit = null;
        for (let j = 1; j < path.length && !hit; j++) {
          const [x, z] = [(path[j] % level.w) + 0.5, Math.floor(path[j] / level.w) + 0.5];
          const [px, pz] = [(path[j - 1] % level.w) + 0.5, Math.floor(path[j - 1] / level.w) + 0.5];
          if ((x - SEAM.S) / (level.w - SEAM.S * 2) < (s.minX ?? 0.25)) continue;
          const found = pickKineticTargets(level, (o) => pose(o), { x, z, yaw: Math.atan2(-(x - px), -(z - pz)) }, { ...s, mark: k + 1 }, used);
          if (found.length) hit = found;
        }
        expect(hit, `nivå ${depth} (${s.kind}) skjer aldri langs hovedveien`).not.toBeNull();
        for (const t of hit) {
          used.add(t.i);
          // markOnly (et nivå bygget for hånd): det som står der, merket eller ikke.
          if (!s.markOnly) expect(level.objects[t.i].kinetic, `nivå ${depth} ${t.id}: ikke det som ble lagt ut`).toBe(k + 1);
          if (s.kind !== 'cornerCrash' && s.kind !== 'jolt') expect(t.dist, `nivå ${depth} ${t.id}`).toBeLessThanOrEqual(9);
          if (s.kind === 'cornerCrash') expect(t.seen, `nivå ${depth}: braket rundt hjørnet ses`).toBe(false);
        }
      }
    }
  });

  it('det som er merket, står på gulvet (ikke i ballbingen), og er en løs ting', { timeout: 60000 }, () => {
    for (const depth of PLANNED) {
      const zone = makeZone({ index: depth - 1, letter: depth - 1 });
      const { level } = zone;
      for (const o of level.objects.filter((q) => q.kinetic)) {
        expect(level.tiles[o.z * level.w + o.x], `nivå ${depth} ${o.id}`).toBe(TILE.FLOOR);
        expect(OBJECTS[o.id].loose || OBJECTS[o.id].soft, o.id).toBeTruthy();
      }
    }
  });
});
