// Feil proporsjoner: dørene med feil størrelse (gen/noclip-doors.js) og gangen i falskt perspektiv (gen/special-rooms-scale.js).
import { describe, it, expect } from 'vitest';
import { createLevel, TILE } from '../src/core/level.js';
import { ceilingAt, HEADROOM } from '../src/core/heights.js';
import { OBJECTS, objectFits, objectPose } from '../src/core/objects.js';
import { DOOR_SCALE, WRONG_DOORS, placeWrongDoor } from '../src/gen/noclip-doors.js';
import { makeZone } from '../src/gen/zones.js';
import { applySpecial } from '../src/gen/specials.js';
import { reachableCells } from '../src/gen/tapes.js';
import { buildProp } from '../src/world/props.js';
import { mulberry32 } from '../src/core/rng.js';

describe('dørene med feil størrelse', () => {
  it('står på de faste nivåene, mot en vegg man når, med plass under taket', { timeout: 60000 }, () => {
    for (const [depth, kind] of Object.entries(WRONG_DOORS)) {
      const { level } = makeZone({ index: Number(depth) - 1, letter: Number(depth) - 1 });
      const doors = level.objects.filter((o) => o.id === 'walldoor');
      expect(doors, `nivå ${depth}`).toHaveLength(1);
      const o = doors[0];
      expect(o.scale).toBe(DOOR_SCALE[kind]);
      expect(objectFits(level, o)).toBe(true);
      const p = objectPose(level, o);
      expect(p.y + p.h, `nivå ${depth}`).toBeLessThan(ceilingAt(level, o.x, o.z));
    }
    expect(Object.values(WRONG_DOORS)).toContain('giant');
    expect(Object.values(WRONG_DOORS)).toContain('tiny');
  });

  it('den høye døren kommer ikke der taket er lavt', () => {
    const l = createLevel({ theme: 'office', w: 10, h: 10, height: 2.6 });
    for (let z = 1; z < 9; z++) for (let x = 1; x < 9; x++) l.tiles[z * l.w + x] = TILE.FLOOR;
    expect(placeWrongDoor(l, [4, 4], 'giant')).toBe(null);
    const tiny = placeWrongDoor(l, [4, 4], 'tiny');
    expect(objectPose(l, tiny).h).toBeCloseTo(OBJECTS.walldoor.size[1] * DOOR_SCALE.tiny);
    expect(buildProp('walldoor').length).toBeGreaterThanOrEqual(2); // karmen; bladet er temaets dørmodell (doorLeaf)
    expect(OBJECTS.walldoor.doorLeaf).toHaveLength(3);
  });
});

describe('gangen i falskt perspektiv', () => {
  /** Et avlangt rom (x 3–14, z 2–6) med en dør i hver ende, mellom to rom. */
  function hall() {
    const l = createLevel({ theme: 'office', w: 18, h: 9, height: 2.8 });
    for (let z = 1; z < 8; z++) for (let x = 1; x < 17; x++) if (x !== 2 && x !== 15) l.tiles[z * l.w + x] = TILE.FLOOR;
    for (let x = 3; x <= 14; x++) l.tiles[1 * l.w + x] = l.tiles[7 * l.w + x] = TILE.WALL; // rommet er z 2–6
    l.tiles[4 * l.w + 2] = TILE.DOOR;
    l.tiles[3 * l.w + 15] = TILE.DOOR;
    l.spawn = { x: 1.5, z: 4.5, a: 0 };
    return l;
  }

  it('smalner til én rute foran døren, taket synker til så vidt over hodet, og man kommer gjennom', () => {
    const l = hall();
    expect(applySpecial(l, mulberry32(2), 'perspective')).toBe('perspective');
    const open = (x) => [2, 3, 4, 5, 6].filter((z) => l.tiles[z * l.w + x] === TILE.FLOOR);
    const [a, b] = open(3).length > open(14).length ? [3, 14] : [14, 3]; // den brede og den smale enden
    expect(open(a)).toHaveLength(5);
    expect(open(b)).toHaveLength(1);
    expect(ceilingAt(l, b, open(b)[0])).toBeLessThan(ceilingAt(l, a, 4));
    expect(ceilingAt(l, b, open(b)[0])).toBeGreaterThanOrEqual(HEADROOM);
    expect(reachableCells(l, 1.5, 4.5)[4 * l.w + 16]).toBeTruthy(); // gjennom til rommet på den andre siden
  });

  it('ikke i rom med dører langs sidene', () => {
    const l = hall();
    l.tiles[1 * l.w + 8] = TILE.DOOR;
    l.tiles[0 * l.w + 8] = TILE.FLOOR;
    expect(applySpecial(l, mulberry32(2), 'perspective')).toBe(null);
  });
});
