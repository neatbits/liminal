// Stedene i Noclip 4–8, 19 og 26 (gen/scene-carwash.js, scene-party.js, scene-countdown.js, scene-corridor.js, scene-beds.js,
// scene-passage.js, scene-waterpark.js), hver for seg: det stedet handler om, står der. Felles for alle scenene (sperretingen,
// veien gjennom, at alt får plass): noclip-scenes.test.js.
import { describe, expect, it } from 'vitest';
import { TILE } from '../src/core/level.js';
import { DOOR } from '../src/core/doors.js';
import { RAMP } from '../src/core/ramps.js';
import { ceilingAt, floorAt } from '../src/core/heights.js';
import { PASSAGE } from '../src/gen/scene-passage.js';
import { makeZone } from '../src/gen/zones.js';
import { SCENE_LAYOUTS } from '../src/gen/noclip-scenes.js';
import { CARWASH } from '../src/gen/scene-carwash.js';
import { PARTY } from '../src/gen/scene-party.js';
import { COUNTDOWN } from '../src/gen/scene-countdown.js';
import { SAME } from '../src/gen/scene-corridor.js';
import { BEDS } from '../src/gen/scene-beds.js';
import { WATERPARK } from '../src/gen/scene-waterpark.js';
import { CHALK } from '../src/gen/story.js';

const zones = new Map();
const zone = (depth) => {
  if (!zones.has(depth)) zones.set(depth, makeZone({ index: depth - 1, letter: depth - 1 }));
  return zones.get(depth).level;
};
const token = (level) => level.objects.find((o) => o.gateSpot); // scenens ting: ingen sperre lenger (gen/noclip-gates.js)
const of = (level, id) => level.objects.filter((o) => o.id === id);
const isWindow = (level, x, z) => level.tiles[z * level.w + x] === TILE.WALL && (level.meta[z * level.w + x] & 1) === 1;
const cells = (level, test) => level.tiles.reduce((n, t, i) => n + (test(t, i % level.w, Math.floor(i / level.w), i) ? 1 : 0), 0);

describe('stedene i Noclip 4–8, 19 og 26', () => {
  it('er håndbygde scener på sine faste plasser', () => {
    for (const depth of [4, 5, 6, 7, 8, 19, 26]) expect(SCENE_LAYOUTS[depth], `nivå ${depth}`).toBeTruthy();
  });

  it('4: vaskehallen i parkeringshuset – børster, portal, ramper opp til halvdekket og kortautomaten', () => {
    const level = zone(4);
    expect(token(level).id).toBe('cardmachine');
    expect(of(level, 'washbrush').length).toBeGreaterThanOrEqual(2);
    expect(of(level, 'washarch')).toHaveLength(1);
    expect(cells(level, (t, x, z, i) => t === TILE.STAIRS && (level.meta[i] & RAMP) === RAMP)).toBeGreaterThan(0);
    const midB = Math.round((CARWASH.B[0] + CARWASH.B[1]) / 2);
    expect(floorAt(level, midB, CARWASH.SPINE - 3)).toBeCloseTo(CARWASH.DECK / 10); // halvdekket ligger høyere
    expect(level.leds.some((c) => c === CARWASH.LED)).toBe(true); // det blå lyset i vaskehallen
  });

  it('5: selskapsrommene for i morgen – skilt ved hver dør, ballonger og kakeesken i det siste rommet', () => {
    const level = zone(5);
    expect(token(level).id).toBe('cakebox');
    expect(of(level, 'partysign')).toHaveLength(PARTY.ROOMS);
    expect(of(level, 'balloons').length).toBeGreaterThanOrEqual(PARTY.ROOMS);
    const sets = of(level, 'partyset');
    expect(sets).toHaveLength(PARTY.ROOMS - 1);
    expect(token(level).x).toBeGreaterThan(Math.max(...sets.map((o) => o.x))); // kaken står i det siste rommet
    expect(cells(level, (t) => t === TILE.WATER)).toBeGreaterThan(0); // ballbingen i lekehallen
  });

  it('6: rommene teller ned og krymper, og etter den gløtte døren kommer den største salen', () => {
    const level = zone(6);
    expect(token(level).id).toBe('deskphone');
    const chalk = of(level, 'chalk').sort((a, b) => a.x - b.x);
    expect(chalk.map((o) => CHALK[o.v].lines.join(' '))).toEqual(COUNTDOWN.ROOMS.map((r) => CHALK[r[3]].lines.join(' ')));
    const ceils = chalk.map((o) => ceilingAt(level, o.x, o.z));
    for (let k = 1; k < ceils.length; k++) expect(ceils[k]).toBeLessThanOrEqual(ceils[k - 1]); // lavere og lavere
    expect(cells(level, (t, x, z, i) => t === TILE.DOOR && level.meta[i] === DOOR.AJAR)).toBeGreaterThanOrEqual(1);
    expect(Math.max(...level.ceilings)).toBe(COUNTDOWN.FINAL.ceil);
  });

  it('7: den samme gangen mellom ulike kontorrom – samme klokke på samme plass, og stolen i den siste', () => {
    const level = zone(7);
    expect(token(level).id).toBe('clock');
    const clocks = of(level, 'clock');
    expect(clocks).toHaveLength(SAME.ROOMS.length - 1);
    expect(new Set(clocks.map((c) => `${c.z},${c.rot}`)).size).toBe(1);
    expect(token(level).x).toBe(Math.max(...clocks.map((c) => c.x))); // sperren er i den siste gangen
    expect(of(level, 'serverrack').length).toBeGreaterThanOrEqual(4);
  });

  it('8: sengebutikken bak rullegitrene – rader med senger, og vekkerklokka og skoene ved den som er sovet i', () => {
    const level = zone(8);
    expect(token(level).id).toBe('alarmclock');
    expect(of(level, 'double_bed').length).toBeGreaterThanOrEqual(8);
    expect(of(level, 'shutter').length).toBeGreaterThanOrEqual(6);
    const shoes = of(level, 'shoes');
    expect(shoes).toHaveLength(1);
    expect(Math.hypot(shoes[0].x - token(level).x, shoes[0].z - token(level).z)).toBeLessThan(3);
    expect(Math.hypot(token(level).x - BEDS.SLEPT[0], token(level).z - BEDS.SLEPT[1])).toBeLessThan(3);
    expect(cells(level, (t, x, z, i) => isWindow(level, x, z))).toBeGreaterThan(0); // lyset som har flyttet seg
  });

  it('19: passasjen i gullys – høyt tak med buer og kuppel, rullegitre, trær og vinduer mot sola', () => {
    const level = zone(19);
    expect(token(level).id).toBe('register');
    expect(of(level, 'conservatoryarch').length).toBeGreaterThanOrEqual(6);
    expect(of(level, 'shutter').length).toBeGreaterThanOrEqual(10);
    expect(ceilingAt(level, Math.round((PASSAGE.DOME[0] + PASSAGE.DOME[1]) / 2), PASSAGE.MID)).toBeGreaterThanOrEqual(7);
    expect(cells(level, (t, x, z) => isWindow(level, x, z))).toBeGreaterThan(10);
  });

  it('26: badelandet – lagunen med øya, fossen, livredderstolen og høyttaleren som mikrofonen gjør stille', () => {
    const level = zone(26);
    expect(token(level).id).toBe('microphone');
    expect(of(level, 'waterfall')).toHaveLength(1);
    expect(of(level, 'paspeaker')).toHaveLength(1);
    expect(of(level, 'lifeguard')).toHaveLength(1);
    expect(of(level, 'rockpool').length).toBeGreaterThanOrEqual(8);
    expect(level.soundSpots.some((s) => s.hush)).toBe(true);
    const { ISLAND } = WATERPARK;
    expect(level.tiles[ISLAND.z0 * level.w + ISLAND.x0]).toBe(TILE.FLOOR);
    expect(level.tiles[(ISLAND.z0 - 2) * level.w + ISLAND.x0]).toBe(TILE.WATER); // øya ligger ute i vannet
    expect(level.poolGlow).toBeTruthy(); // lyset fra under vannet
    expect(level.tint).toBe('warm');
  });
});
