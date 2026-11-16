import { describe, expect, it } from 'vitest';
import { makeZone, zoneOffset, SEAM, seamWest, seamDoorX } from '../src/gen/zones.js';
import { endStoreZone, endLamp, END_STORE } from '../src/gen/end-store.js';
import { LAST_LEVEL } from '../src/gen/noclip-levels.js';
import { NOCLIP } from '../src/gen/noclip.js';
import { ENDING, ENDING_TEXT } from '../src/gen/noclip-ending.js';
import { walkReach } from '../src/gen/zone-paths.js';
import { objectFits } from '../src/core/objects.js';
import { TILE } from '../src/core/level.js';
import { ceilingAt } from '../src/core/heights.js';
import { parkedCars } from '../src/world/parking.js';
import { LETTERS } from '../src/gen/letters.js';

describe('butikken etter nivå 100 (gen/end-store.js)', () => {
  const store = endStoreZone();
  const { level, entry } = store;

  it('er området etter nivå 100, sist, uten vei tilbake', () => {
    expect(END_STORE.INDEX).toBe(LAST_LEVEL);
    expect(makeZone({ index: LAST_LEVEL }).level.tiles).toEqual(level.tiles);
    expect([store.last, store.store, store.noReturn, store.exit]).toEqual([true, true, true, null]);
    // Døren i butikkens kopi av gangen er vegg: gangen er stengt bak deg.
    expect(level.tiles[(entry + 1) * level.w + seamDoorX(level, true)]).toBe(TILE.WALL);
  });

  it('gangen inn ligger oppå gangen ut av nivå 100: samme bredde, tak og plass', () => {
    const last = makeZone({ index: LAST_LEVEL - 1 });
    const [dx] = zoneOffset(last, store);
    expect(dx).toBe(last.level.w - SEAM.S);
    for (let x = seamWest(); x < SEAM.S; x++) {
      for (let r = 0; r < 3; r++) {
        const [a, b] = [last.level.tiles[(last.exit + r) * last.level.w + dx + x], level.tiles[(entry + r) * level.w + x]];
        expect(b, `x ${x}, rad ${r}`).toBe(a);
        expect(ceilingAt(level, x, entry + r)).toBeCloseTo(ceilingAt(last.level, dx + x, last.exit + r));
      }
    }
  });

  it('fra gangen kommer man gjennom lagerveggen og helt fram til lampen på disken', () => {
    const reach = walkReach(level, seamWest() + 0.5, entry + 1.5);
    const lamp = endLamp();
    const front = [Math.floor(lamp.x), Math.floor(lamp.z) + 1]; // foran disken
    expect(reach[front[1] * level.w + front[0]]).toBe(1);
    expect(Math.hypot(front[0] + 0.5 - lamp.x, front[1] + 0.5 - lamp.z)).toBeLessThan(ENDING.REACH);
  });

  it('er tom: lørdag ettermiddag, men ingen bak kassen, ingen firkant og ingen biler; lampen og kvitteringen står på disken', () => {
    expect([level.sky, level.tint]).toEqual([ENDING.SKY, ENDING.TINT]);
    expect(level.objects.some((o) => o.id === 'cashier')).toBe(false);
    expect(level.objects.some((o) => o.id === NOCLIP.MARK)).toBe(false);
    expect(level.deserted).toBe(true);
    expect(parkedCars(level)).toEqual([]);
    expect(parkedCars({ ...level, deserted: false }).length).toBeGreaterThan(0); // butikken ellers har biler
    for (const id of [ENDING.LAMP.id, 'receipt']) expect(level.objects.some((o) => o.id === id && o.x === ENDING.LAMP.x + SEAM.S), id).toBe(true);
    for (const o of level.objects) expect(objectFits(level, o), `${o.id} ${o.x},${o.z}`).toBe(true);
  });

  it('sluttsiden og brev 99 svarer til en tom butikk', () => {
    expect(LETTERS[98]).toMatch(/If the store is empty, wait by the lamps/);
    expect(ENDING_TEXT.join(' ')).toMatch(/no one at the tills/);
    expect(ENDING_TEXT.join(' ')).toMatch(/Ellis says hello/);
  });
});
