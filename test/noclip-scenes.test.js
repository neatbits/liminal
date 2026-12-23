// Scenene fra brevene i Noclip (gen/noclip-scenes.js): nivåene i SCENE_LAYOUTS er bygget for hånd rundt det brevet forteller,
// og scenegjenstanden er nivåets sperreting. De nyeste scenene hver for seg: noclip-scenes-more.test.js.
import { describe, expect, it } from 'vitest';
import { TILE } from '../src/core/level.js';
import { OBJECTS, objectFits } from '../src/core/objects.js';
import { objectPose } from '../src/core/object-pose.js';
import { doorInfo, DOOR } from '../src/core/doors.js';
import { houses } from '../src/core/houses.js';
import { SCENE_LAYOUTS } from '../src/gen/noclip-scenes.js';
import { WARM_CHAIR } from '../src/gen/scene-office.js';
import { SURVEYOR } from '../src/gen/scene-surveyor.js';
import { GATES } from '../src/gen/gate-items.js';
import { CHALK } from '../src/gen/story.js';
import { makeZone } from '../src/gen/zones.js';
import { noclipLevel } from '../src/gen/noclip-levels.js';
import { SEAM } from '../src/gen/zone-corridor.js';
import { walkReach, blocked } from '../src/gen/zone-paths.js';
import { blockedPockets, MIN_POCKET } from '../src/gen/passage.js';
import { isLooseInstance } from '../src/core/loose-props.js';

const zones = new Map();
const zone = (depth) => {
  if (!zones.has(depth)) zones.set(depth, makeZone({ index: depth - 1, letter: null }));
  return zones.get(depth);
};
const DEPTHS = Object.keys(SCENE_LAYOUTS).map(Number);
const token = (level) => level.objects.find((o) => o.gateSpot); // scenens ting: ingen sperre lenger (gen/noclip-gates.js)

describe('scenene fra brevene (gen/noclip-scenes.js)', () => {
  it.each(DEPTHS)('nivå %i: scenen, med sperretingen der scenen satte den, og en vei gjennom', (depth) => {
    const { level, entry, exit } = zone(depth);
    expect(noclipLevel(depth).layout).toBe(SCENE_LAYOUTS[depth]);
    expect(level.scene).toBe(SCENE_LAYOUTS[depth]);
    const o = token(level);
    expect(o?.id).toBe(GATES[depth - 1].id);
    expect(o.gate).toBeUndefined();
    expect(level.gate).toBeUndefined();
    expect(level.objects.filter((q) => q.gateSpot)).toHaveLength(1);
    for (const q of level.objects) expect(objectFits(level, q), `${q.id} ${q.x},${q.z}`).toBe(true);
    // Fra gangen inn til gangen ut til fots, og ingen del stengt av møbler (gen/passage.js). Fra åpningen inn: gangen inn kan
    // være en krypegang (48), og den går man ikke gjennom oppreist.
    const reach = walkReach(level, SEAM.S + 0.5, entry + 1.5, blocked(level));
    const out = [0, 1, 2, 3].some((k) => reach[(exit + k) * level.w + level.w - SEAM.S - 1]);
    expect(out).toBe(true);
    const mouth = [0, 1, 2].map((k) => [SEAM.S + 0.5, entry + k + 0.5]);
    expect(blockedPockets(level, mouth).parts.filter((p) => p.length >= MIN_POCKET)).toHaveLength(0);
    // Tingen står inne i området, ikke i gangene, og man kommer helt bort til den.
    expect(o.x > SEAM.S && o.x < level.w - SEAM.S - 1).toBe(true);
  }, 60000);

  it('14: alle stolene er skjøvet inn mot pulten, unntatt den varme, som er dratt ut og snudd', () => {
    const { level } = zone(14);
    const chairs = level.objects.filter((o) => o.id === 'officechair');
    const warm = token(level);
    expect(chairs.length).toBeGreaterThan(60);
    for (const c of chairs.filter((q) => q !== warm)) {
      expect(c.rot).toBe(2);
      expect(c.off).toEqual([0, -WARM_CHAIR.TUCK]);
    }
    expect([1, 3]).toContain(warm.rot);
    expect(warm.off[1]).toBeCloseTo(WARM_CHAIR.PULLED);
    // Stolene står fast (hver løs stol er et eget nett og legeme), bortsett fra de få en hendelse skal røre.
    const loose = chairs.filter((c) => isLooseInstance(c, OBJECTS));
    expect(loose.length).toBeLessThanOrEqual(4);
    expect(loose.every((c) => c.kinetic)).toBe(true);
    expect(level.meta.some((m, i) => level.tiles[i] === TILE.WALL && m & 1)).toBe(true); // dagslys
  });

  it('54: skrivemaskinen står oppå den gamle pulten blant skrankene', () => {
    const { level } = zone(54);
    const t = token(level);
    const desk = level.objects.find((o) => o.id === 'desk' && o.x === t.x && o.z === t.z);
    expect(desk).toBeTruthy();
    expect(objectPose(level, t).y).toBeCloseTo(OBJECTS.desk.surface, 2);
    expect(level.objects.filter((o) => o.id === 'checkin').length).toBeGreaterThan(5);
  });

  it('58: døren i betongen med krittet ved siden av, og S-3 og S-2 på pilarene', () => {
    const { level } = zone(58);
    const d = token(level);
    expect(d.id).toBe('walldoor');
    expect(level.tiles[d.z * level.w + d.x + 1]).toBe(TILE.WALL); // veggen bak (rot 1: mot vest)
    const chalk = level.objects.filter((o) => o.id === 'chalk').map((o) => o.v);
    expect(chalk).toEqual(expect.arrayContaining(Object.values(SURVEYOR.CHALK)));
    expect(CHALK[SURVEYOR.CHALK.door].lines.join(' ')).toMatch(/KNOCK IF YOU'RE ELLIS/);
  });

  it('59: et bitte lite hus i jordet, med lampen inne og døren lukket', () => {
    const { level } = zone(59);
    const lamp = token(level);
    const house = houses(level).find((r) => lamp.x > r.x0 && lamp.x < r.x1 - 1 && lamp.z > r.z0 && lamp.z < r.z1 - 1);
    expect(house).toBeTruthy();
    let inside = 0;
    for (let z = house.z0; z < house.z1; z++) for (let x = house.x0; x < house.x1; x++) if (level.tiles[z * level.w + x] === TILE.FLOOR) inside++;
    expect(inside).toBe(2); // plass til én som ligger
    const door = level.tiles.findIndex((t, i) => t === TILE.DOOR && Math.abs((i % level.w) - lamp.x) <= 2 && Math.abs(Math.floor(i / level.w) - lamp.z) <= 2);
    expect(doorInfo(level, door % level.w, Math.floor(door / level.w)).state).toBe(DOOR.CLOSED);
    // Lampen er på, og den er det eneste lyset i huset (ingen taklampe): skjermen lyser selv (world/object-glow.js).
    expect(lamp.id).toBe('tablelamplit');
    for (let z = house.z0; z < house.z1; z++) for (let x = house.x0; x < house.x1; x++) expect(level.lights[z * level.w + x]).toBe(0);
  });

  it('63: bilen i hotellgangen, og skoleklokken i bassenghallen', () => {
    const { level } = zone(63);
    const car = token(level);
    expect(car.id).toBe('smallcar');
    expect(level.objects.filter((o) => o.id === 'walldoor').length).toBeGreaterThan(6);
    expect(level.objects.some((o) => o.id === 'clock')).toBe(true);
    expect(level.tiles.some((t) => t === TILE.WATER)).toBe(true);
  });

  it('62: Gate 0-avgangshallen med avgangstavle, tomme køsperrer og bagasjen i køen', () => {
    const { level } = zone(62);
    expect(token(level).id).toBe('luggage');
    expect(level.objects.some((o) => o.id === 'fidsgate0')).toBe(true);
    expect(level.objects.filter((o) => o.id === 'stanchion').length).toBeGreaterThan(10);
  });

  it('72: barnerommet med en enslig boks midt i salen, dør utenpå og pappesken inni', () => {
    const { level } = zone(72);
    expect(token(level).id).toBe('cardbox');
    expect(level.objects.some((o) => o.id === 'walldoor')).toBe(true);
    expect(level.tiles.some((t) => t === TILE.DOOR)).toBe(true);
  });

  it('81: hotellsalen med søyler, lukkede dører og bunken av brev på sidebordet', () => {
    const { level } = zone(81);
    const papers = token(level);
    expect(papers.id).toBe('papers');
    expect(level.objects.some((o) => o.id === 'sidetable' && o.x === papers.x && o.z === papers.z)).toBe(true);
    expect(level.objects.filter((o) => o.id === 'walldoor').length).toBeGreaterThan(10);
  });
});
