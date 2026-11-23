import { describe, expect, it } from 'vitest';
import { createLevel, TILE } from '../src/core/level.js';
import { fillInterior, fillRect } from '../src/gen/util.js';
import { terrainAt, terrainCorner, terrainSpan, isOutdoor } from '../src/core/terrain.js';
import { groundAt, headAt } from '../src/core/heights.js';
import { moveCircle } from '../src/world/collision.js';
import { BODY } from '../src/core/crawl.js';
import { outdoorMask, houses, roofTop, ROOF } from '../src/core/houses.js';
import { railSides } from '../src/core/railings.js';
import { paintWindows, windowInfo } from '../src/core/windows.js';
import { DOOR, setDoor } from '../src/core/doors.js';
import { objectPose } from '../src/core/object-pose.js';
import { createDaylight, sunDirection } from '../src/world/daylight.js';
import { buildWorldMeshes } from '../src/world/world-meshes.js';
import { collectLights } from '../src/world/lighting.js';

/** Et felt med ett hus: vegger 10–17 × 10–15, dør mot sør midt på (13, 15). */
function field(theme = 'meadow') {
  const level = createLevel({ theme, w: 30, h: 26 });
  fillInterior(level);
  fillRect(level, 10, 10, 17, 15, TILE.WALL);
  fillRect(level, 11, 11, 16, 14, TILE.FLOOR);
  level.tiles[15 * level.w + 13] = TILE.DOOR;
  setDoor(level, 13, 15, DOOR.CLOSED);
  return level;
}

describe('under åpen himmel (core/terrain.js, core/houses.js)', () => {
  it('terrenget går jevnt mellom rutene: hjørnene er snittet, og høyden er sammenhengende over kantene', () => {
    const level = field();
    level.floors[5 * level.w + 5] = 6; // 0,6 m midt i én rute
    expect(isOutdoor(level)).toBe(true);
    expect(terrainCorner(level, 5, 5)).toBeCloseTo(0.15); // én av fire ruter
    expect(groundAt(level, 5, 5)).toBeCloseTo(0.15); // i hjørnet: snittet
    const mid = groundAt(level, 5.5, 5.5); // midten: rund topp, litt over snittet av hjørnene og under ruten selv
    expect(mid).toBeGreaterThan(0.15);
    expect(mid).toBeLessThan(0.6);
    for (const z of [4.2, 5.5, 5.9]) expect(groundAt(level, 5.9999, z)).toBeCloseTo(groundAt(level, 6.0001, z), 3); // ingen kant
    // … og ingen knekk: helningen er den samme rett på hver side av rutegrensen.
    const slope = (x) => (groundAt(level, x + 0.001, 5.5) - groundAt(level, x - 0.001, 5.5)) / 0.002;
    expect(slope(5.998)).toBeCloseTo(slope(6.002), 1);
    // Innendørs temaer har fortsatt flate ruter med trinn.
    const indoor = field('backrooms');
    indoor.floors[5 * indoor.w + 5] = 6;
    expect(groundAt(indoor, 5.5, 5.5)).toBeCloseTo(0.6);
    expect(railSides(level, 5, 5)).toEqual([]); // ingen rekkverk langs åsene
  });

  it('har ikke noe tak under åpen himmel – oppe på åsene slår man ikke hodet – men vanlig tak inne i huset', () => {
    const level = field();
    // En ås: 3 dm stigning per rute vestover fra x = 9.
    for (let z = 1; z < level.h - 1; z++) for (let x = 1; x < 9; x++) level.floors[z * level.w + x] = (9 - x) * 3;
    const y = groundAt(level, 2.5, 5.5);
    expect(headAt(level, 2.5, 5.5, y)).toBeGreaterThan(y + 10);
    expect(headAt(level, 13.5, 12.5, 0)).toBeCloseTo(level.height); // inne
    // Ned åsen og opp igjen, også med et hopp i toppen: ingenting stopper en.
    let [x, z, base] = [1.6, 5.5, groundAt(level, 1.6, 5.5)];
    for (let k = 0; k < 120; k++) {
      [x, z] = moveCircle(level, x, z, 0.05, 0, 0.25, true, base);
      base = groundAt(level, x, z, base);
    }
    expect(x).toBeGreaterThan(7);
    expect(headAt(level, 1.5, 5.5, groundAt(level, 1.5, 5.5)) - groundAt(level, 1.5, 5.5)).toBeGreaterThan(BODY + 1);
  });

  it('finner huset: inne/ute, rektangelet med veggene (døra utvider det ikke), og saltaket', () => {
    const level = field();
    const mask = outdoorMask(level);
    expect(mask[12 * level.w + 12]).toBe(0);
    expect(mask[16 * level.w + 13]).toBe(1);
    expect(outdoorMask(field('office'))).toBeNull();
    const [house] = houses(level);
    expect(house).toMatchObject({ x0: 10, z0: 10, x1: 18, z1: 16, alongX: true });
    expect(roofTop(house, 14, house.z0)).toBeCloseTo(house.eave); // takfoten ved veggen
    expect(roofTop(house, 14, 13)).toBeCloseTo(house.eave + house.rise); // mønet midt over
    expect(roofTop(house, 14, house.z0 - ROOF.OVERHANG)).toBeLessThan(house.eave); // utstikket heller videre ned
    // En dør alene i ytterveggen er ikke et hus.
    const lone = field();
    lone.tiles[0 * lone.w + 4] = TILE.DOOR;
    expect(houses(lone)).toHaveLength(1);
  });

  it('vinduer i husveggen vender inn i huset, og lampene utendørs blir ikke til armaturer', () => {
    const level = field();
    expect(paintWindows(level, [[12, 10]], true)).toBe(1);
    expect(windowInfo(level, 12, 10).n).toEqual([0, 1]);
    level.lights[3 * level.w + 3] = 1; // ute
    level.lights[12 * level.w + 12] = 1; // inne
    expect(collectLights(level).filter((l) => !l.object).map((l) => [l.cx, l.cz])).toEqual([[12, 12]]);
  });

  it('dagslys ute (sol og himmel), skygge bak huset, og ingenting inne', () => {
    const level = field();
    const day = createDaylight(level);
    const sun = sunDirection();
    expect(sun[1]).toBeGreaterThan(0.6); // solen står høyt, som i himmelbildet
    const open = day(4.5, 0.01, 20.5, 0, 1, 0);
    expect(open[0]).toBeGreaterThan(0.9);
    expect(day(13.5, 0.01, 12.5, 0, 1, 0)).toBeNull(); // inne
    // Rett bak huset sett fra solen ligger bakken i skygge.
    const [bx, bz] = [13.5 - Math.sign(sun[0]) * 1, (sun[2] > 0 ? 10 : 16) - Math.sign(sun[2]) * 0.6];
    const shade = day(bx, 0.01, bz, 0, 1, 0);
    expect(shade[0]).toBeLessThan(open[0] * 0.7);
    // Taket får lys ovenfra.
    const [house] = houses(level);
    expect(day(14, roofTop(house, 14, 13) + 0.01, 13, 0, 1, 0)).not.toBeNull();
    expect(createDaylight(field('office'))).toBeNull();
  });

  it('gjerdet står på kanten bak ruten og følger terrenget', () => {
    const level = field();
    level.floors[5 * level.w + 5] = 3;
    const pose = objectPose({ ...level, objects: [{ id: 'picketfence', x: 5, z: 5, rot: 0 }] }, { id: 'picketfence', x: 5, z: 5, rot: 0 });
    expect(pose.z).toBeCloseTo(5);
    expect(pose.y).toBeCloseTo(terrainAt(level, 5.5, 5));
  });

  it('flatene: ikke noe tak ute, tak og tregulv inne, saltak, gavler og bakken utenfor kartet', () => {
    const { meshes } = buildWorldMeshes(field());
    expect(meshes.ceiling.vertexCount).toBe(0);
    for (const key of ['houseCeiling', 'houseFloor', 'houseWall', 'roof', 'gable', 'groundFar', 'fence', 'floor', 'wall']) expect(meshes[key].vertexCount, key).toBeGreaterThan(0); // fence: langs kanten
    // Den usynlige ytterveggen har ingen topp (ellers en mørk strek langs kanten); husveggene har.
    const caps = [];
    for (const key of ['caps', 'mass']) for (let v = 0; v < meshes[key].vertexCount; v++) caps.push(meshes[key].pos[v * 3 + 2]);
    expect(caps.some((z) => z < 1)).toBe(false);
    expect(caps.some((z) => z >= 10 && z <= 16)).toBe(true);
    const indoor = buildWorldMeshes(field('backrooms')).meshes;
    for (const key of ['houseCeiling', 'roof', 'groundFar', 'fence']) expect(indoor[key].vertexCount, key).toBe(0);
  });
});

describe('bakken under en gjenstand (core/terrain.js terrainSpan)', () => {
  it('gir det samme på flat bakke (rask vei) som å prøve den, også ved siden av en skråning', () => {
    const level = createLevel({ theme: 'meadow', w: 20, h: 20 });
    fillInterior(level);
    expect(terrainSpan(level, 3, 3, 12, 9)).toEqual([0, 0]);
    for (let x = 10; x < 19; x++) for (let z = 1; z < 19; z++) level.floors[z * 20 + x] = (x - 9) * 2; // en skråning i øst
    const [lo, hi] = terrainSpan(level, 3, 3, 14, 9);
    expect(lo).toBeCloseTo(Math.min(terrainAt(level, 3, 3), terrainAt(level, 13.99, 8.99)), 1);
    expect(hi).toBeGreaterThan(0.5);
    expect(terrainSpan(level, 2, 2, 5, 5)).toEqual([0, 0]); // langt nok unna skråningen
  });
});