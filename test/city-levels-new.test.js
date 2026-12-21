// De ni nivåene i betongbyen som tok plassen til halvparten av utsiktsnivåene (gen/city-levels.js): boligkorridoren (33),
// modellbyen (38), undergangen (44), takbanen (56), kjøletårnet (75), gårdsrommet (77), taubanen (91), lesebroen (93) og
// råbygget (95) – og det de trenger: skallet man står inne i (world/flight-city-lathe.js) og kabinen som går (view3d/cable-car.js).
import { describe, expect, it } from 'vitest';
import { makeZone } from '../src/gen/zones.js';
import { cityLayout } from '../src/world/flight-city.js';
import { inArc, shellRings } from '../src/world/flight-city-lathe.js';
import { CABLE_RIDE, cabinAt, stationAt, stepOutAt } from '../src/view3d/cable-car.js';
import { CABLE, carriedLevel } from '../src/gen/city-cablecar.js';
import { CITY_DEPTHS } from '../src/gen/city-levels.js';
import { COOLING } from '../src/gen/city-cooling.js';
import { UNDERPASS } from '../src/gen/city-underpass.js';
import { MODEL, modelTables } from '../src/gen/city-model.js';
import { HOUSING } from '../src/gen/city-housing.js';
import { railSides } from '../src/core/railings.js';
import { walkReach } from '../src/gen/zone-paths.js';
import { floorAt } from '../src/core/heights.js';
import { TILE } from '../src/core/level.js';
import { OBJECTS } from '../src/core/objects.js';

const zone = (depth) => makeZone({ index: depth - 1, letter: depth - 1 });

describe('skallet man står inne i (world/flight-city-lathe.js)', () => {
  it('vinkelspennene virker også over ±π', () => {
    expect(inArc(Math.PI, [Math.PI - 0.2, Math.PI + 0.2])).toBe(true);
    expect(inArc(-Math.PI + 0.1, [Math.PI - 0.2, Math.PI + 0.2])).toBe(true);
    expect(inArc(0.05, [-0.2, 0.2])).toBe(true);
    expect(inArc(1, [-0.2, 0.2])).toBe(false);
  });

  it('hullenes kanter blir egne ringer, med radiusen langs profilen', () => {
    const rings = shellRings([[0, 10], [10, 6]], [[0, 1, 2, 4]]);
    expect(rings.map(([y]) => y)).toEqual([0, 2, 4, 10]);
    expect(rings[1][1]).toBeCloseTo(9.2);
  });
});

describe('kjøletårnet (75)', () => {
  it('har skallet i byen, rommelig rundt stillaset, med hull der maskinrommene står', () => {
    const { level } = zone(75);
    const city = cityLayout(level.flight, [level.w, level.h]);
    expect(city.lathes).toHaveLength(1);
    const shell = city.lathes[0];
    const r = shellRings(shell.profile).find(([y]) => y >= COOLING.FLOOR / 10)[1];
    const [x0, z0, x1, z1] = COOLING.RING;
    const [cx, cz] = COOLING.CENTRE;
    expect(Math.hypot(x1 + 1 - cx, z1 + 1 - cz)).toBeLessThan(r - 1); // hjørnene av stillaset er inne i tårnet
    expect(Math.hypot(x0 - cx, z0 - cz)).toBeLessThan(r - 1);
    expect(shell.holes.some((h) => inArc(Math.PI, h))).toBe(true); // vest: maskinrommet man kommer fra
    expect(shell.holes.some((h) => inArc(0, h))).toBe(true);
  });

  it('har den låste døren og nøkkelen på stillaset (gen/noclip-things.js), og man går rundt', () => {
    const { level } = zone(75);
    expect(level.locks).toHaveLength(1);
    expect(level.objects.some((o) => o.id === 'key')).toBe(true);
    // Stillaset er en ring: man når alle fire hjørnene.
    const reach = walkReach(level, COOLING.WEST[0] + 2.5, 32.5, undefined, false);
    const [x0, z0, x1, z1] = COOLING.RING; // hjørnene har søyler
    for (const [x, z] of [[x0 + 1, z0 + 1], [x1 - 1, z0 + 1], [x0 + 1, z1 - 1], [x1 - 1, z1 - 1]]) expect(reach[z * level.w + x], `${x},${z}`).toBeTruthy();
  });
});

describe('undergangen (44)', () => {
  it('har trappene opp til gata, vern rundt reposet og en låst port ytterst, og hull i gata over trappene', async () => {
    const { level } = zone(44);
    const street = UNDERPASS.STREET / 10;
    expect(level.flight.ground).toBeCloseTo(street - 0.05);
    const tops = [[52, 9, 0, -1], [34, 39, 0, 1]];
    for (const [x, z, dx, dz] of tops) {
      expect(floorAt(level, x, z)).toBeCloseTo(street);
      expect(railSides(level, x, z).some((s) => s.dx === dx && s.dz === dz && s.kind === 'guard'), `${x},${z}`).toBe(true);
    }
    // Reposet har vern mot gata også på sidene (ingen vegg der), og porten står ytterst.
    for (const [x, z, dx] of [[51, 10, -1], [53, 10, 1], [33, 38, -1], [35, 38, 1]]) {
      expect(railSides(level, x, z).some((s) => s.dx === dx && s.kind === 'guard'), `side ${x},${z}`).toBe(true);
    }
    const gates = level.objects.filter((o) => o.id === 'stairgate');
    expect(gates.map((o) => [o.x, o.z])).toEqual([[52, 9], [34, 39]]);
    // Hull i gata over trappeløpene, ikke over reposet.
    const { groundRects } = await import('../src/world/flight-city.js');
    const rects = groundRects([0, 0, level.w, level.h], level.flight.holes);
    const covered = (x, z) => rects.some(([x0, z0, x1, z1]) => x > x0 && x < x1 && z > z0 && z < z1);
    expect(covered(52.5, 16.5)).toBe(false); // over trappa mot nord
    expect(covered(34.5, 32.5)).toBe(false);
    expect(covered(52.5, 10.5)).toBe(true); // reposet står i høyde med gata
    expect(covered(10, 40)).toBe(true);
  });
});

describe('modellbyen (38)', () => {
  it('har modellbordene i salen, én tomt tom, tårnet på gulvet og en vei rundt til øst', () => {
    const { level } = zone(38);
    expect(level.theme).toBe('mall');
    const tables = level.objects.filter((o) => o.id === 'citymodel');
    expect(tables.length).toBe(modelTables().length); // alle bordene fikk plass, side om side
    expect(tables.length).toBeGreaterThanOrEqual(20);
    expect(tables.filter((o) => o.v >= 1000).length).toBe(1);
    expect(new Set(tables.map((o) => o.v % 1000)).size).toBe(tables.length); // hvert bord sin bit av byen
    expect(level.objects.some((o) => o.id === 'modeltower')).toBe(true);
    const reach = walkReach(level, level.spawn.x, level.spawn.z, undefined, false);
    const [ex0, ez0, ex1, ez1] = MODEL.EAST;
    expect(reach[Math.floor((ez0 + ez1) / 2) * level.w + ex1 - 2]).toBeTruthy();
    expect(OBJECTS.citymodel.size[0]).toBe(MODEL.TABLE);
  });
});

describe('taubanen (91)', () => {
  it('kabinen (modellen) henger ved perrongen i vest bak vernet, og løpet er lufta', () => {
    const { level } = zone(91);
    const cab = level.objects.find((o) => o.cable);
    expect(cab.id).toBe('cablecab');
    expect(OBJECTS.cablecab.shell).toBe(true);
    expect(OBJECTS.cablecab.file).toBe('cable_car');
    expect(OBJECTS.cablecab.size[0] / 2).toBeCloseTo(CABLE.CAB[0], 1); // halve lengden i level.cable er modellens
    expect(OBJECTS.cablecab.size[1] + CABLE.FLOOR / 10).toBeLessThan(CABLE.ROOF / 10); // opphenget under taket i stasjonen
    expect(level.cable.dock).toEqual(CABLE.DOCK);
    for (const z of [CABLE.LANE[1], CABLE.LANE[3]]) {
      expect(railSides(level, CABLE.WEST[2], z).some((s) => s.dx === 1 && s.kind === 'guard'), `vest ${z}`).toBe(true);
      expect(railSides(level, CABLE.EAST[0], z).some((s) => s.dx === -1 && s.kind === 'guard'), `øst ${z}`).toBe(true);
    }
    const [x0, z0] = level.cable.lane;
    expect(level.below[z0 * level.w + x0 + 10]).toBe(1);
    // Uten kabinen kommer man ikke over, med den kommer man gjennom.
    const from = [CABLE.WEST[0] + 2.5, CABLE.Z];
    const goal = (CABLE.LANE[1] + 1) * level.w + CABLE.EAST[0] + 2;
    expect(walkReach(level, ...from, undefined, false)[goal]).toBeFalsy();
    expect(walkReach(carriedLevel(level), ...from, undefined, false)[goal]).toBeTruthy();
  });

  it('turen går jevnt fra stasjon til stasjon og ender der', () => {
    const [a, b] = CABLE.DOCK;
    expect(cabinAt(a, b, 0).x).toBe(a);
    expect(cabinAt(a, b, CABLE_RIDE.ride / 2).x).toBeCloseTo((a + b) / 2);
    expect(cabinAt(a, b, CABLE_RIDE.ride * 0.1).x - a).toBeLessThan((b - a) * 0.1); // rolig ut
    expect(cabinAt(a, b, CABLE_RIDE.ride + 1)).toEqual({ x: b, done: true });
  });

  it('E virker ved kanten av hver perrong, og man settes ut på perrongen innenfor vernet', () => {
    const { level } = zone(91);
    const spec = level.cable;
    const [lx0, , lx1] = spec.lane;
    expect(stationAt(spec, lx0 - 1, spec.z)).toBe(0);
    expect(stationAt(spec, lx1 + 1, spec.z + 1)).toBe(1);
    expect(stationAt(spec, lx0 - 5, spec.z)).toBeNull(); // for langt unna
    expect(stationAt(spec, lx0 - 1, spec.z + 6)).toBeNull(); // ikke ved løpet
    for (const side of [0, 1]) {
      const [x, z] = stepOutAt(spec, side);
      expect(floorAt(level, Math.floor(x), Math.floor(z))).toBeCloseTo(spec.y); // på perrongen, ikke i lufta
      expect(stationAt(spec, x, z)).toBe(side);
    }
    expect(stepOutAt(spec, 0)[0]).toBeLessThan(spec.dock[0] - spec.half[0]);
    expect(stepOutAt(spec, 1)[0]).toBeGreaterThan(spec.dock[1] + spec.half[0]);
  });
});

describe('de andre (33, 56, 77, 93, 95)', () => {
  it('har det som gjør dem til seg selv', () => {
    const ids = (d) => new Set(zone(d).level.objects.map((o) => o.id));
    const flat = zone(33).level;
    expect(flat.tiles[HOUSING.FLAT[1] * flat.w + 32]).toBe(TILE.DOOR); // døra som står på gløtt
    expect(flat.objects.filter((o) => o.id === 'walldoor').length).toBeGreaterThan(15);
    for (const id of ['hoopstand', 'courtlines', 'lotlamp']) expect(ids(56)).toContain(id);
    for (const id of ['playground', 'trampoline', 'gardenlamp']) expect(ids(77)).toContain(id);
    for (const id of ['librarybookcase', 'bankerslamp', 'openbook']) expect(ids(93)).toContain(id);
    for (const id of ['halfwall', 'ghostlight', 'tablelamplit', 'sheetsofa']) expect(ids(95)).toContain(id);
  });
});

describe('byen rundt nivåene i byen (world/flight-city.js)', () => {
  it('har ingen snudde bokser (gata over gulvet i undergangen, bakken over 0 i gårdsrommet) og ingenting som stikker opp av gata over salene', () => {
    for (const depth of CITY_DEPTHS) {
      const { level } = zone(depth);
      if (!level.flight) continue; // gateplanet (79) har byen sin egen vei
      const city = cityLayout(level.flight, [level.w, level.h]);
      for (const b of city.boxes) expect(b[4] - b[1], `${depth}: ${b.join(',')}`).toBeGreaterThan(0);
    }
  });
});
