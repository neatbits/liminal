// Plassen for leiren i Noclip og leiren lagt inn i nivået (gen/camp-site.js), lyset den bakes med (world/lighting.js), og at den
// står der igjen når området lages på nytt (gen/zones.js makeZone).
import { describe, it, expect } from 'vitest';
import { TILE, LIGHT, createLevel } from '../src/core/level.js';
import { autoLights } from '../src/core/ops.js';
import { setDoor, DOOR } from '../src/core/doors.js';
import { fillRect } from '../src/gen/util.js';
import { yawFromDir } from '../src/core/spawn.js';
import { objectFits } from '../src/core/objects.js';
import { CAMP } from '../src/core/camp.js';
import { campSpot, campSearch, campLevel, campRoom, campObjects, packedLevel, campSeats, siteCell, facingOf, SITE } from '../src/gen/camp-site.js';
import { collectLights } from '../src/world/lighting.js';
import { reachableCells } from '../src/gen/tapes.js';
import { makeZone } from '../src/gen/zones.js';
import { storeLevel } from '../src/gen/noclip.js';

/** En hall på 20 × 14 med lys, og en vegg med dør ved x = 14 (rommet bak er et annet rom). */
function hall() {
  const level = createLevel({ theme: 'office', w: 20, h: 14, height: 3 });
  fillRect(level, 1, 1, 18, 12, TILE.FLOOR);
  fillRect(level, 14, 1, 14, 12, TILE.WALL);
  fillRect(level, 14, 6, 14, 6, TILE.DOOR);
  setDoor(level, 14, 6, DOOR.CLOSED);
  autoLights(level, { spacing: 3, state: LIGHT.ON });
  level.objects = [];
  return level;
}

describe('plassen for leiren (gen/camp-site.js)', () => {
  it('finner en plass rett fram i en åpen hall: man sitter ved bålet der man står', () => {
    const level = hall();
    const site = campSpot(level, 3.5, 6.5, yawFromDir(1, 0));
    expect(site).toEqual({ x: 4, z: 6, rot: 3 });
    expect(facingOf(yawFromDir(0, 1))).toBe(0);
  });

  it('mot en vegg: en plass ved siden av, aldri på den andre siden av veggen, og aldri oppå en', () => {
    const level = hall();
    for (const [x, z] of [[12.5, 6.5], [13.5, 2.5], [2.5, 11.5]]) {
      const { site } = campSearch(level, x, z, yawFromDir(1, 0));
      expect(site, `${x}, ${z}`).not.toBeNull();
      const cells = [];
      for (let u = SITE.U[0]; u <= SITE.U[1]; u++) for (let v = SITE.V[0]; v <= SITE.V[1]; v++) cells.push(siteCell(site, u, v));
      expect(cells.every(([cx]) => cx < 14)).toBe(true);
      const solid = campObjects(site).filter((o) => o.id !== 'campmat');
      expect(solid.some((o) => o.x === Math.floor(x) && o.z === Math.floor(z))).toBe(false);
    }
  });

  it('alle gjenstandene får plass, og ingenting man nådde, blir stengt inne', () => {
    const level = hall();
    const site = campSpot(level, 3.5, 6.5, yawFromDir(1, 0));
    const camp = campLevel(level, site);
    const added = camp.objects.filter((o) => o.camp);
    expect(added.map((o) => o.id).sort()).toEqual(['campkit', 'camplight', 'campmat', 'tent']);
    for (const o of added) expect(objectFits(camp, o, camp.objects), o.id).toBe(true);
    const before = reachableCells(level, 3.5, 6.5);
    const after = reachableCells(camp, 3.5, 6.5);
    expect(after[12 * 20 + 12]).toBe(1); // hjørnet bortenfor leiren
    expect(before.reduce((a, b) => a + b, 0)).toBeGreaterThan(100);
  });

  it('ikke i en smal gang (der den ville stengt veien), og ikke inntil skjøtgangene', () => {
    const level = createLevel({ theme: 'office', w: 30, h: 9, height: 3 });
    fillRect(level, 1, 3, 28, 5, TILE.FLOOR); // en gang tre ruter bred
    level.objects = [];
    expect(campSearch(level, 4.5, 4.5, yawFromDir(1, 0))).toEqual({ site: null, why: 'cuts' });
    const open = hall();
    expect(campSearch(open, 3.5, 6.5, yawFromDir(1, 0), [7, 18])).toEqual({ site: null, why: 'edge' }); // lykta ville stått for langt vest
    const tiny = createLevel({ theme: 'office', w: 12, h: 12, height: 3 });
    fillRect(tiny, 4, 4, 6, 6, TILE.FLOOR); // et rom på 3 × 3
    tiny.objects = [];
    expect(campSearch(tiny, 5.5, 5.5, 0)).toEqual({ site: null, why: 'space' });
  });

  it('ikke oppå gjenstander eller i lavt tak', () => {
    const level = hall();
    level.objects = [{ id: 'table', x: 6, z: 6, rot: 0 }];
    const site = campSpot(level, 3.5, 6.5, yawFromDir(1, 0));
    if (site) for (let u = SITE.U[0]; u <= SITE.U[1]; u++) for (let v = SITE.V[0]; v <= SITE.V[1]; v++) expect(siteCell(site, u, v)).not.toEqual([6, 6]);
    const low = hall();
    low.height = 2.2;
    expect(campSearch(low, 3.5, 6.5, yawFromDir(1, 0))).toEqual({ site: null, why: 'low' });
    const full = hall(); // møbler overalt rundt en
    full.objects = [];
    for (let x = 1; x < 14; x += 2) for (let z = 1; z < 13; z += 2) if (x !== 3 || z !== 7) full.objects.push({ id: 'table', x, z, rot: 0 });
    expect(campSearch(full, 3.5, 6.5, yawFromDir(1, 0))).toEqual({ site: null, why: 'things' });
  });

  it('rommet rundt lykta stopper ved døren og innen rekkevidden', () => {
    const level = hall();
    const room = campRoom(level, { x: 10, z: 6 });
    expect(room[6 * 20 + 10]).toBe(1);
    expect(room[6 * 20 + 13]).toBe(1);
    expect(room[6 * 20 + 14]).toBe(0); // døren
    expect(room[6 * 20 + 15]).toBe(0); // rommet bak
    const big = createLevel({ theme: 'office', w: 60, h: 40, height: 3 });
    fillRect(big, 1, 1, 58, 38, TILE.FLOOR);
    const far = campRoom(big, { x: 1, z: 20 });
    expect(far[20 * 60 + 1 + SITE.ROOM]).toBe(1); // akkurat innenfor rekkevidden
    expect(far[(20 - 18) * 60 + 1 + 18]).toBe(0); // på skrå: utenfor
  });
});

describe('lyset i leiren (world/lighting.js)', () => {
  it('lampene i rommet bakes i leirens kanal, lykta i sin, og ingen andre lamper i dem', () => {
    const level = hall();
    level.lights[3 * 20 + 16] = LIGHT.FLICKER; // en blinkende lampe i rommet bak
    const camp = campLevel(level, { x: 5, z: 6, rot: 3 });
    const lights = collectLights(camp);
    const lamps = lights.filter((l) => !l.object);
    const inRoom = lamps.filter((l) => camp.camp.room[l.cz * 20 + l.cx]);
    expect(inRoom.length).toBeGreaterThan(3);
    for (const l of inRoom) expect([l.state, l.group]).toEqual([LIGHT.FLICKER, CAMP.DIM]);
    const lamp = lights.find((l) => l.object && l.lamp);
    expect([lamp.state, lamp.group]).toEqual([LIGHT.FLICKER, CAMP.FIRE]);
    const behind = lamps.find((l) => l.cx === 16 && l.cz === 3);
    expect(behind.state).toBe(LIGHT.FLICKER);
    expect([CAMP.DIM, CAMP.FIRE]).not.toContain(behind.group);
  });

  it('pakket: leiren og lyset dens er borte, og ingenting står igjen', () => {
    const level = hall();
    const packed = packedLevel(campLevel(level, { x: 5, z: 6, rot: 3 }));
    expect(packed.camp).toBeUndefined();
    expect(packed.fireGroup).toBeUndefined();
    expect(packed.objects).toEqual([]);
    expect(collectLights(packed).length).toBe(collectLights(level).length);
  });

  it('der man sitter, er foran lykta og vendt mot den; der man ligger, er på underlaget', () => {
    const site = { x: 5, z: 6, rot: 3 }; // innover mot +x
    const { sit, lie } = campSeats(site);
    expect(sit.x).toBeCloseTo(4.45);
    expect(sit.z).toBeCloseTo(6.5);
    expect(sit.yaw).toBeCloseTo(yawFromDir(1, 0));
    const mat = campObjects(site).find((o) => o.id === 'campmat');
    expect(Math.floor(lie.z)).toBe(mat.z);
  });
});

describe('leiren i Noclip', () => {
  it('står der igjen når området lages på nytt (en tur man fortsetter)', () => {
    const bare = makeZone({ index: 9 }).level;
    const w = bare.w;
    let site = null;
    for (let x = 12; x < w - 12 && !site; x++) for (let z = 3; z < bare.h - 3 && !site; z++) {
      if (bare.tiles[z * w + x] === TILE.FLOOR) site = campSpot(bare, x + 0.5, z + 0.5, yawFromDir(1, 0), [9, w - 10]);
    }
    expect(site).not.toBeNull();
    const again = makeZone({ index: 9, camp: { zone: 9, ...site } }).level;
    expect(again.camp).toMatchObject({ x: site.x, z: site.z, fire: CAMP.FIRE, dim: CAMP.DIM });
    expect(again.objects.filter((o) => o.camp)).toHaveLength(4);
  });

  it('sekken ligger foran firkanten i butikken', () => {
    const store = storeLevel();
    const kit = store.objects.find((o) => o.id === CAMP.KIT);
    expect([kit.x, kit.z]).toEqual([store.noclip.x, store.noclip.z]);
  });
});
