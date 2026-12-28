// Tester for de nye utvidelsene i Pool Day: dyp ende + stupebrett, flytende badering,
// glass-badstue, svømmekanal til utebasseng i snøen, retro LED-display, 14. knapp (Rain) og lyder.
import { describe, expect, it } from 'vitest';
import { poolDayLevel, POOL_DAY } from '../src/gen/pool-day.js';
import { SAUNA, OUTDOOR, outdoorWaterCells } from '../src/gen/pool-sauna.js';
import { TILE, getTile, WATER_SURFACE } from '../src/core/level.js';
import { depthAt, floorAt, ceilingAt } from '../src/core/heights.js';
import { canDiveAt } from '../src/core/dive.js';
import { doorInfo, DOOR } from '../src/core/doors.js';
import { skyCell } from '../src/core/sky-cells.js';
import { DESK_START } from '../src/core/pool-keep.js';
import { poolTemps } from '../src/world/pool-led.js';
import { stepFloatRing, FLOAT_RING, DIVING_RINGS } from '../src/world/pool-float.js';
import { RAIN_LEVELS } from '../src/world/pool-rain.js';
import { upperWaterData } from '../src/world/pool-day-parts.js';
import { POOL_SOUNDS } from '../src/audio/pool-buffers.js';
import { buildWorldMeshes } from '../src/world/world-meshes.js';
import { moveCircle } from '../src/world/collision.js';
import { UnderwaterFX } from '../src/view3d/underwater.js';
import { PoolDuckThrow } from '../src/view3d/pool-duck-throw.js';
import { DuckLoop } from '../src/world/duck-loop.js';
import { slidePath } from '../src/core/slides.js';
import { mulberry32 } from '../src/core/rng.js';
import { railSides } from '../src/core/railings.js';
import { getTheme } from '../src/core/themes.js';
import { windowInfo } from '../src/core/windows.js';
import * as THREE from 'three';

describe('Pool Day utvidelser', () => {
  const level = poolDayLevel();

  it('har dyp ende (2,6 m) egnet for dykking, stupebrett og bassengstige ved dypenden', () => {
    const { DEEP } = POOL_DAY;
    expect(depthAt(level, DEEP.x0 + 2, DEEP.z0 + 2)).toBeCloseTo(2.6, 2);
    expect(canDiveAt(level, DEEP.x0 + 2.5, DEEP.z0 + 2.5, -2.6)).toBe(true);
    // Grunnere del mot øst/sør holder fortsatt 1,4 m.
    expect(depthAt(level, 14, 14)).toBeCloseTo(1.4, 2);
    const board = level.objects.find((o) => o.id === 'divingboard');
    expect(board).toBeTruthy();
    expect([board.x, board.z, board.rot]).toEqual(POOL_DAY.DIVING_BOARD);
    expect(level.objects.filter((o) => o.id === 'swimladder').length).toBeGreaterThanOrEqual(3);
    expect(DIVING_RINGS).toHaveLength(4);
  });

  it('har glass-badstue bak sørøstveggen med ulåst dør, glassfronter, ovn og badstubenker', () => {
    const [dx, dz] = SAUNA.DOOR;
    expect(doorInfo(level, dx, dz)).toMatchObject({ state: DOOR.CLOSED, oneSided: false });
    expect(ceilingAt(level, 29, 30)).toBeCloseTo(SAUNA.CEILING, 2);
    expect(level.objects.filter((o) => o.id === 'glasswall' && o.z === 27)).toHaveLength(2);
    expect(level.objects.some((o) => o.id === 'saunastove' && o.x === SAUNA.STOVE[0] && o.z === SAUNA.STOVE[1])).toBe(true);
    expect(level.objects.filter((o) => o.id === 'saunabench').length).toBeGreaterThanOrEqual(3);
  });

  it('har svømmekanal gjennom østveggen ut i åpent utebasseng med sammenhengende vannflate', () => {
    const { CHANNEL, POOL, DECK } = OUTDOOR;
    expect(getTile(level, 35, 6)).toBe(TILE.FLOOR);
    expect(getTile(level, 35, 7)).toBe(TILE.FLOOR);
    expect(ceilingAt(level, 35, 6)).toBeCloseTo(OUTDOOR.ARCH_CEILING, 2);
    // Utebassenget ligger under åpen himmel (OPEN) uten vinduer rundt eller inngjerdet forhøyning ved (40, 7).
    expect(skyCell(level, POOL.z0 * level.w + POOL.x0)).toBe(true);
    expect(floorAt(level, POOL.x0 + 1, POOL.z0 + 1)).toBeCloseTo(POOL.floor, 2);
    expect(floorAt(level, 40, 7)).toBeCloseTo(POOL.floor, 2);
    expect(railSides(level, 40, 7)).toEqual([]);
    expect(windowInfo(level, 42, 7)).toBeNull();
    expect(windowInfo(level, 38, 2)).toBeNull();
    expect(floorAt(level, DECK.x1, DECK.z0)).toBeCloseTo(DECK.floor, 2);
    expect(getTheme('poolday').surfaces.floor.tex).toBe('spaStone');
    expect(outdoorWaterCells().length).toBeGreaterThan(30);
    // Sammenhengende vannmesh over både øvre basseng, kanal og utebasseng.
    const withOut = upperWaterData(level.poolDay.basin, null);
    const withoutOut = upperWaterData({ ...level.poolDay.basin, extra: [] }, null);
    expect(withOut.vertexCount).toBeGreaterThan(withoutOut.vertexCount);
    // Meshene bygger feilfritt med utvidet bredde, glassbadstue og åpent utebasseng.
    const { meshes } = buildWorldMeshes(level);
    expect(meshes.shopGlass.vertexCount).toBeGreaterThan(0);
    expect(meshes.windowGlass.vertexCount).toBeGreaterThan(0);
  });

  it('baderingen driver med strømmen og følger bølgene innenfor det store bassenget', () => {
    const ring = { x: 9.5, y: WATER_SURFACE, z: 9.5, vx: 0, vz: 0, yaw: 0, tiltX: 0, tiltZ: 0 };
    for (let k = 0; k < 180; k++) {
      stepFloatRing(ring, 1 / 60, level.poolDay, [0.12, 0.08], () => 0.18, () => [0.15, -0.1], k / 60);
    }
    expect(ring.y).toBeGreaterThan(WATER_SURFACE + 0.15);
    expect(ring.x).toBeGreaterThanOrEqual(POOL_DAY.LOWER.x0 + FLOAT_RING.RADIUS - 1e-6);
    expect(ring.x).toBeLessThanOrEqual(POOL_DAY.LOWER.x1 + 1 - FLOAT_RING.RADIUS + 1e-6);
    expect(Math.abs(ring.tiltX) + Math.abs(ring.tiltZ)).toBeGreaterThan(0.05);
  });

  it('retro LED-temperaturer reagerer på døgn, snøstorm, peis, bobler og badstue', () => {
    const dayMild = poolTemps({ hour: 14, snowDensity: 0, fireAmount: 0, jetsMode: 0, saunaHeat: 0 });
    const nightStorm = poolTemps({ hour: 2, snowDensity: 0.95, fireAmount: 1, jetsMode: 3, saunaHeat: 1 });
    expect(nightStorm.out).toBeLessThan(dayMild.out - 6);
    expect(nightStorm.air).toBeGreaterThan(dayMild.air + 0.5);
    expect(nightStorm.water).toBeGreaterThan(dayMild.water);
    expect(nightStorm.sauna).toBeGreaterThan(dayMild.sauna + 10);
  });

  it('kontrollbordet har 14. valg (rain) og tilhørende romlyder (poolrain, outwind)', () => {
    expect(DESK_START.rain).toBe(0);
    expect(RAIN_LEVELS).toHaveLength(4);
    expect(POOL_SOUNDS.poolrain).toBeTruthy();
    expect(POOL_SOUNDS.outwind).toBeTruthy();
    expect(level.soundSpots.some((s) => s.kind === 'poolrain')).toBe(true);
    expect(level.soundSpots.some((s) => s.kind === 'outwind')).toBe(true);
  });

  it('ingen usynlig vegg under stupebrettet ved svømming eller dykking', () => {
    // Stupebrettet står på (8, 2, rot=0) og strekker seg over vannet ved x = 8,5, z = 3..6,5.
    let [sx, sz] = [7.4, 4.5];
    for (let k = 0; k < 20; k++) [sx, sz] = moveCircle(level, sx, sz, 0.12, 0, 0.28, true, -2.6);
    expect(sx).toBeGreaterThan(9.2); // svømmer rett under brettet uten hindring

    let [dx, dz] = [7.4, 4.5];
    for (let k = 0; k < 20; k++) [dx, dz] = moveCircle(level, dx, dz, 0.12, 0, 0.28, 'dive', -1.8, 0.72);
    expect(dx).toBeGreaterThan(9.2); // dykker rett under brettet uten hindring
  });

  it('undervannståken tilbakestiller rommets opprinnelige tåketetthet når man kommer opp', () => {
    const baseDensity = 0.012;
    const viewer = {
      mode: 'walk',
      level,
      camera: { position: { y: -1.2 } },
      walk: { base: 0, walker: { x: 6.5, z: 6.5 } },
      scene: { fog: { color: new THREE.Color('#c9bfb2'), density: baseDensity }, background: new THREE.Color('#c9bfb2') },
      world: { water: { setUnderwater() {} } },
      audio: { setUnderwater() {} },
      hud: { root: { classList: { toggle() {} } } },
    };
    const fx = new UnderwaterFX(viewer);
    for (let k = 0; k < 25; k++) { fx.update(1 / 30); fx.applyFog(); }
    expect(viewer.scene.fog.density).toBeGreaterThan(0.09);

    // Kommer opp over vannflaten igjen: tåken glir helt tilbake til baseDensity (henger ikke igjen).
    viewer.camera.position.y = 0.25;
    for (let k = 0; k < 40; k++) { fx.update(1 / 30); fx.applyFog(); }
    expect(fx.amount).toBe(0);
    expect(viewer.scene.fog.density).toBeCloseTo(baseDensity, 6);
  });

  it('alle endene i Pool Day kan løftes opp og kastes tilbake i bassenget', () => {
    const loop = new DuckLoop(level.poolDay, slidePath(level, level.slides[0]).samples, mulberry32(2), 10);
    const duck = loop.ducks[0];
    Object.assign(duck, { state: 'lower', x: 8.5, y: WATER_SURFACE, z: 8.5 });
    const cam = { position: new THREE.Vector3(8.5, 0.8, 9.6), getWorldDirection: (out) => out.set(0, -0.45, -0.89).normalize() };
    const run = {
      active: true,
      run: { level },
      loop,
      keep: { kindOf: () => ({ label: 'Sky Stripes' }) },
      ex: { v: { camera: cam, walk: { active: true, paused: false, sound: false, walker: { yaw: 0, pitch: 0.25, vx: 0, vz: 0 } } } },
    };
    const dt = new PoolDuckThrow(run);
    expect(dt.prompt()).toBe('E – pick up Sky Stripes');
    expect(dt.use()).toBe(true);
    expect(dt.held).toBe(duck);
    expect(duck.state).toBe('held');
    dt._throw(0.4);
    expect(dt.held).toBeNull();
    expect(duck.state).toBe('thrown');
    for (let k = 0; k < 120; k++) dt.update(1 / 60);
    expect(['lower', 'upper', 'landed']).toContain(duck.state);
    dt.dispose();
  });
});
