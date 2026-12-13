import { describe, expect, it } from 'vitest';
import { createLevel, TILE } from '../src/core/level.js';
import { fillTiles, rectIndices } from '../src/core/ops.js';
import { OBJECTS } from '../src/core/objects.js';
import { LOOSE_SPECS, canBeLoose, isLooseInstance } from '../src/core/loose-props.js';
import { SoftPhysics } from '../src/world/softphysics.js';

function room(objects) {
  const level = createLevel({ w: 14, h: 10, theme: 'office' });
  fillTiles(level, rectIndices(level, { x0: 1, z0: 1, x1: 12, z1: 8 }), TILE.FLOOR);
  level.objects = objects;
  return level;
}

const run = (phys, seconds, player = null) => {
  for (let t = 0; t < seconds; t += 1 / 60) phys.step(1 / 60, typeof player === 'function' ? player(t) : player);
};

describe('fysikk på lette gulv- og bordobjekter (core/loose-props.js + world/softphysics.js)', () => {
  it('kobler gyldig loose-fysikk på alle 40+ lette objekter og beskytter nøkkel-/historieobjekter', () => {
    expect(Object.keys(LOOSE_SPECS).length).toBeGreaterThanOrEqual(38);
    for (const id of Object.keys(LOOSE_SPECS)) {
      expect(OBJECTS[id]?.loose, id).toBeTruthy();
      expect(OBJECTS[id].loose.mass, id).toBeGreaterThan(0);
    }
    expect(isLooseInstance({ id: 'officechair' }, OBJECTS)).toBe(true);
    expect(isLooseInstance({ id: 'mug' }, OBJECTS)).toBe(true);
    expect(isLooseInstance({ id: 'mug', gate: 12 }, OBJECTS)).toBe(false);
    expect(isLooseInstance({ id: 'foldingchair', ellisCamp: true }, OBJECTS)).toBe(false);
    expect(isLooseInstance({ id: 'dryduck', wrongDuck: true }, OBJECTS)).toBe(false);
    expect(isLooseInstance({ id: 'desk' }, OBJECTS)).toBe(false);
    expect(isLooseInstance({ id: 'cinemaseat' }, OBJECTS)).toBe(false);
  });

  it('en fast stol (o.fixed) står fast, men kan fortsatt velges til en hendelse, og da er den løs', () => {
    expect(isLooseInstance({ id: 'officechair', fixed: true }, OBJECTS)).toBe(false);
    expect(canBeLoose({ id: 'officechair', fixed: true }, OBJECTS)).toBe(true);
    expect(isLooseInstance({ id: 'officechair', fixed: true, kinetic: 1 }, OBJECTS)).toBe(true);
    expect(canBeLoose({ id: 'officechair', fixed: true, gate: 14 }, OBJECTS)).toBe(false);
  });

  it('en kaffekopp og en perm står støtt oppå et skrivebord uten å falle gjennom, og faller av når man dytter borti dem', () => {
    const level = room([
      { id: 'desk', x: 6, z: 4, rot: 0 },
      { id: 'mug', x: 6, z: 4, rot: 0 },
      { id: 'binder', x: 7, z: 4, rot: 0 },
    ]);
    const phys = new SoftPhysics(level);
    expect(phys.blocks.length).toBe(2); // bare koppen og permen, ikke selve pulten
    run(phys, 2);
    const [mugStill] = phys.poses();
    expect(mugStill.y).toBeGreaterThan(0.74); // blir stående oppå skrivebordet (~0,788 m)
    // Spilleren børster hele veien langs kanten av den 2 m brede pulten: koppen dyttes over kanten og lander på gulvet.
    run(phys, 3, (t) => ({ x: 5.5 + Math.min(t, 1.8) * 1.8, y: 0, z: 4.5, vx: t < 1.8 ? 1.8 : 0, vz: 0 }));
    const [mugHit] = phys.poses();
    expect(mugHit.x).toBeGreaterThan(7.5);
    expect(mugHit.y).toBeLessThan(0.2); // nede på gulvet
  });

  it('kontorstol og pappeske flytter seg når spilleren går inn i dem, mens ultralette ting aldri stopper spilleren', () => {
    const level = room([
      { id: 'officechair', x: 6, z: 4, rot: 0 },
      { id: 'cardbox', x: 6, z: 6, rot: 0 },
      { id: 'dryduck', x: 6, z: 2, rot: 0 },
    ]);
    const phys = new SoftPhysics(level);
    run(phys, 2.5, (t) => ({ x: 4.5 + Math.min(t, 1.5) * 1.6, y: 0, z: 4.5, vx: t < 1.5 ? 1.6 : 0, vz: 0 }));
    const [chair] = phys.poses();
    expect(chair.x).toBeGreaterThan(6.8);
    // Ultralette ting (< 1,8 kg) skyver ikke spilleren bakover i pushOut.
    expect(phys.pushOut(6.5, 6.5, 0.28, 0)).toEqual([6.5, 6.5]);
    expect(phys.pushOut(6.5, 2.5, 0.28, 0)).toEqual([6.5, 2.5]);
  });
});
