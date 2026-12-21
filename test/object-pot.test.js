// Plantene: bare potten stenger, man går gjennom bladene (core/object-pot.js, core/objects.js objectColliders).
import { describe, expect, it } from 'vitest';
import { createLevel, TILE } from '../src/core/level.js';
import { fillTiles, rectIndices } from '../src/core/ops.js';
import { OBJECTS, objectColliders } from '../src/core/objects.js';
import { objectBox, objectPose } from '../src/core/object-pose.js';
import { POT_MIN } from '../src/core/object-pot.js';
import { moveCircle } from '../src/world/collision.js';

const PLANTS = Object.keys(OBJECTS).filter((id) => OBJECTS[id].pot);

function room(objects) {
  const level = createLevel({ w: 12, h: 12, height: 3 });
  fillTiles(level, rectIndices(level, { x0: 1, z0: 1, x1: 10, z1: 10 }), TILE.FLOOR);
  level.objects = objects;
  return level;
}

const colliders = (level) => {
  const out = [];
  for (let z = 0; z < level.h; z++) for (let x = 0; x < level.w; x++) out.push(...objectColliders(level, x, z));
  return out;
};

describe('plantene', () => {
  it('alle plantene i objektvelgeren har en potte', () => {
    // Også parkeringslykten har «pot»: bare stolpen stenger, man går under armene.
    expect(PLANTS.sort()).toEqual(['leafyplant', 'lotlamp', 'palmplant', 'pothos', 'pottedpalm', 'pottedplant', 'pottedtree', 'slimplant', 'yucca']);
  });

  for (const id of PLANTS) {
    it(`${id}: potten ligger inni gjenstanden i alle retninger, og er høy nok til at man ikke går opp på den`, () => {
      for (let rot = 0; rot < 4; rot++) {
        const o = { id, x: 5, z: 5, rot };
        const level = room([o]);
        const box = objectBox(objectPose(level, o));
        const pots = colliders(level);
        expect(pots.length).toBeGreaterThan(0);
        for (const c of pots) {
          expect(c.box[0]).toBeGreaterThanOrEqual(box[0] - 1e-9);
          expect(c.box[2]).toBeLessThanOrEqual(box[2] + 1e-9);
          expect(c.box[1]).toBeGreaterThanOrEqual(box[1] - 1e-9);
          expect(c.box[3]).toBeLessThanOrEqual(box[3] + 1e-9);
          expect(c.top - c.bottom).toBeGreaterThanOrEqual(Math.min(POT_MIN, OBJECTS[id].size[1]) - 1e-9);
          expect((c.box[2] - c.box[0]) * (c.box[3] - c.box[1])).toBeLessThan((box[2] - box[0]) * (box[3] - box[1]));
        }
      }
    });
  }

  it('man går gjennom greinene på palmen, men stopper ved potten', () => {
    const o = { id: 'pottedpalm', x: 5, z: 5, rot: 0 };
    const level = room([o]);
    const p = objectPose(level, o);
    const [pot] = colliders(level);
    const zMid = (pot.box[1] + pot.box[3]) / 2;
    // Fra vest mot potten: stopper ved kanten av potten, ikke ved kanten av bladene.
    const [x] = moveCircle(level, p.x - 2, zMid, 2, 0, 0.3);
    expect(x).toBeGreaterThan(p.x - p.w / 2);
    expect(x).toBeLessThanOrEqual(pot.box[0] - 0.3 + 1e-6);
    // Forbi potten under bladene: ingenting stopper.
    const side = pot.box[3] + 0.35;
    const [x2, z2] = moveCircle(level, p.x - 2, side, 4, 0, 0.3);
    expect(x2).toBeCloseTo(p.x + 2, 5);
    expect(z2).toBeCloseTo(side, 5);
  });

  it('en veltet plante stenger som før (hele gjenstanden)', () => {
    const o = { id: 'pottedpalm', x: 5, z: 5, rot: 0, tip: 1 };
    const level = room([o]);
    const box = objectBox(objectPose(level, o));
    const all = colliders(level);
    expect(all.some((c) => c.box[0] === box[0] && c.box[2] === box[2])).toBe(true);
  });
});
