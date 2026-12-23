// De nyeste scenene fra brevene i Noclip (gen/scene-coats.js, scene-early.js, scene-middle.js, scene-deep.js, scene-end.js), hver for
// seg: det scenen handler om, står der. Felles for alle scenene (sperretingen, veien gjennom, at alt får plass): noclip-scenes.test.js.
import { describe, expect, it } from 'vitest';
import { TILE, LIGHT } from '../src/core/level.js';
import { OBJECTS } from '../src/core/objects.js';
import { objectPose } from '../src/core/object-pose.js';
import { doorInfo, DOOR } from '../src/core/doors.js';
import { FINISH } from '../src/core/finishes.js';
import { makeZone } from '../src/gen/zones.js';
import { COATS } from '../src/gen/scene-coats.js';
import { SHOWROOM } from '../src/gen/store-showroom.js';
import { NOTES } from '../src/gen/story-more.js';
import { handAngles } from '../src/world/live-clocks.js';

const zones = new Map();
const zone = (depth) => {
  if (!zones.has(depth)) zones.set(depth, makeZone({ index: depth - 1, letter: depth - 1 }));
  return zones.get(depth).level;
};
const token = (level) => level.objects.find((o) => o.gateSpot); // scenens ting: ingen sperre lenger (gen/noclip-gates.js)
const of = (level, id) => level.objects.filter((o) => o.id === id);
const lightsIn = (level, [x0, z0, x1, z1]) => {
  let n = 0;
  for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (level.lights[z * level.w + x] !== LIGHT.NONE) n++;
  return n;
};

describe('de nyeste scenene fra brevene', () => {
  it('2: de like rommene på rad, dør i dør, med samme klokke i hvert, og kassen i det siste', () => {
    const level = zone(2);
    expect(token(level).id).toBe('register');
    const clocks = of(level, 'clock');
    expect(clocks).toHaveLength(COATS.ROOMS.length);
    expect(new Set(clocks.map((c) => `${c.z},${c.rot}`)).size).toBe(1); // samme plass i alle rommene
    const doors = [];
    level.tiles.forEach((t, i) => { if (t === TILE.DOOR && i % level.w > 8 && i % level.w < level.w - 9) doors.push(i); });
    expect(doors.length).toBeGreaterThanOrEqual(COATS.ROOMS.length + 1);
    expect(new Set(doors.map((i) => Math.floor(i / level.w))).size).toBe(1); // på én linje
    for (const coat of COATS.ROOMS) expect(of(level, coat.table).length, coat.table).toBeGreaterThanOrEqual(1);
    expect(token(level).x).toBe(Math.max(...clocks.map((c) => c.x))); // kassen står i det siste rommet
  }, 60000);

  it('9: kassettspilleren bak den lukkede døren, og sangen derfra som kan stilles', () => {
    const level = zone(9);
    const box = token(level);
    expect(box.id).toBe('boombox');
    expect(level.soundSpots.filter((s) => s.hush && s.kind === 'mallmuzak')).toHaveLength(1);
    const closed = level.tiles.findIndex((t, i) => t === TILE.DOOR && doorInfo(level, i % level.w, Math.floor(i / level.w)).state === DOOR.CLOSED && Math.abs(Math.floor(i / level.w) - box.z) < 5);
    expect(closed).toBeGreaterThan(0);
    expect(of(level, 'arcade2').length).toBeGreaterThan(40);
  }, 60000);

  it('29: klokkene i klasserommene går (live), og én stol bakerst er dratt ut ved oppslagstavla', () => {
    const level = zone(29);
    expect(token(level).id).toBe('corkboard');
    expect(OBJECTS.schoolclock.live).toBe(true);
    expect(of(level, 'schoolclock').length).toBeGreaterThanOrEqual(8);
    expect(of(level, 'foldingchair').some((c) => c.off && c.rot === 2)).toBe(true);
    expect(level.meta.some((m, i) => level.tiles[i] === TILE.WALL && m & 1)).toBe(true); // vinduer ut
    // Viserne: kl. 3:00:00 står timeviseren en kvart omgang ut, minutt- og sekundviseren rett opp.
    const [h, m, s] = handAngles(new Date(2026, 0, 1, 15, 0, 0));
    expect(h).toBeCloseTo(Math.PI / 2);
    expect(m).toBeCloseTo(0);
    expect(s).toBeCloseTo(0);
    expect(handAngles(new Date(2026, 0, 1, 9, 30, 0))[0]).toBeCloseTo(Math.PI * 2 * (9.5 / 12));
  }, 60000);

  it('30: lesesalen under stille vann, gangbroen tvers over og bankierlampen på lesebordet', () => {
    const level = zone(30);
    const lamp = token(level);
    expect(lamp.id).toBe('bankerslamp');
    expect(of(level, 'librarytable').some((t) => t.x === lamp.x && t.z === lamp.z)).toBe(true);
    const water = level.tiles.filter((t) => t === TILE.WATER).length;
    expect(water).toBeGreaterThan(level.tiles.filter((t) => t === TILE.FLOOR).length * 0.6);
    expect(of(level, 'librarybookcase').length).toBeGreaterThanOrEqual(12);
    expect(level.silentRoom).toBeUndefined(); // ingen mutasjoner i scenene (gen/noclip-ambience.js)
  }, 60000);

  it('45: den høye innerst i blindgangen, mellom to dører – bare én – og radioen er av til man skrur den på', () => {
    const level = zone(45);
    const tall = of(level, 'tallone');
    expect(tall).toHaveLength(1); // brevets egen (gen/story.js) legges ikke i tillegg
    expect(tall[0].vanish).toBe(true);
    const doors = of(level, 'walldoor').filter((d) => d.x === tall[0].x);
    expect(doors.map((d) => d.z - tall[0].z).sort()).toEqual([-1, 1]);
    const radio = token(level);
    expect(radio).toMatchObject({ id: 'radio', off: true });
    expect(radio.x - tall[0].x).toBeLessThanOrEqual(18); // fra lobbyen ses han innerst i gangen (han er svart: lenger inn ble han borte i mørket)
    expect(level.lights[tall[0].z * level.w + tall[0].x]).toBeGreaterThan(0); // lampen over ham
  }, 60000);

  it('48: møbelbutikken har butikkens utstillinger på de samme plassene, uten ekspeditør, og lampen med prislappen', () => {
    const level = zone(48);
    const lamp = token(level);
    expect(lamp.id).toBe('tablelamp');
    expect(of(level, 'pricetag')).toHaveLength(1);
    expect(of(level, 'cashier')).toHaveLength(0);
    const sofa = SHOWROOM.find(([id]) => id === 'sofa');
    const bed = SHOWROOM.find(([id]) => id === 'double_bed');
    const [s, b] = [of(level, 'sofa')[0], of(level, 'double_bed')[0]];
    expect([b.x - s.x, b.z - s.z]).toEqual([bed[1] - sofa[1], bed[2] - sofa[2]]); // samme planløsning
    expect(of(level, 'glasswall').length).toBeGreaterThan(5);
  }, 60000);

  it('64: kjøkkenskuffen i veggen, én, over et stykke kjøkkengulv', () => {
    const level = zone(64);
    const drawer = token(level);
    expect(drawer.id).toBe('walldrawer');
    expect(of(level, 'walldrawer')).toHaveLength(1);
    expect(level.finish[drawer.z * level.w + drawer.x]).toBe(FINISH.TILES);
  }, 60000);

  it('74: møblene under laken i det nesten mørke badet, og lenestolen ved bassenget', () => {
    const level = zone(74);
    expect(token(level).id).toBe('classicarmchair');
    expect(level.objects.length).toBeGreaterThanOrEqual(25);
    expect(level.objects.some((o) => o.id.startsWith('sheet'))).toBe(false);
    expect(lightsIn(level, [0, 0, level.w - 1, level.h - 1])).toBeLessThanOrEqual(8);
    expect(level.tiles.some((t) => t === TILE.WATER)).toBe(true);
  }, 60000);

  it('76: klokka på disken ved billettluka, ferskenboksen og lappen, og toget – uten oversvømmelse', () => {
    const level = zone(76);
    const bell = token(level);
    expect(bell.id).toBe('deskbell');
    expect(objectPose(level, bell).y).toBeCloseTo(OBJECTS.counter.surface ?? 0.9, 1);
    const note = of(level, 'note').find((n) => Math.abs(n.x - bell.x) <= 2 && n.z === bell.z);
    expect(NOTES[note.v].text).toBe('I rang the bell too.');
    expect(of(level, 'peachtin').length).toBeGreaterThanOrEqual(1);
    expect(of(level, 'subwaycar').length).toBe(2);
    expect(level.tiles.some((t) => t === TILE.WATER)).toBe(false);
  }, 60000);

  it('89: den grå døren innerst i den mørke sidegangen, under én lampe', () => {
    const level = zone(89);
    const door = token(level);
    expect(door.id).toBe('walldoor');
    expect(lightsIn(level, [door.x - 1, door.z, door.x + 1, door.z + 9])).toBe(1);
    expect(of(level, 'hospitalbed').length).toBeGreaterThanOrEqual(10);
  }, 60000);

  it('99: lampene på nattbord langs midtgangen, alle tent, og klokka på disken ved utgangen', () => {
    const level = zone(99);
    const bell = token(level);
    expect(bell.id).toBe('deskbell');
    const lamps = of(level, 'tablelamplit');
    expect(lamps.length).toBeGreaterThanOrEqual(20);
    for (const l of lamps) expect(of(level, 'nightstand').some((n) => n.x === l.x && n.z === l.z)).toBe(true);
    expect(bell.x).toBeGreaterThan(Math.max(...lamps.map((l) => l.x)));
  }, 60000);
});
