// Tester for klatrebare bassengstiger (core/pool-ladders.js, gen/pool-ladders.js),
// fri dykking (core/dive.js, view3d/dive.js) og undervannspassasjen på nivå 26 (gen/scene-waterpark.js).
import { describe, expect, it } from 'vitest';
import { createLevel, TILE, WATER_SURFACE } from '../src/core/level.js';
import { fillZone } from '../src/core/zones.js';
import { getTheme } from '../src/core/themes.js';
import { headAt } from '../src/core/heights.js';
import { swimLadderDepth, swimLadderPose, nearSwimLadder } from '../src/core/pool-ladders.js';
import { addPoolLadders } from '../src/gen/pool-ladders.js';
import { DIVE, canDiveAt, canSurfaceAt, diveCeilingAt } from '../src/core/dive.js';
import { Walker } from '../src/view3d/walker.js';
import { waterparkLevel, WATERPARK } from '../src/gen/scene-waterpark.js';
import { poolDayOverlookLevel } from '../src/gen/scene-poolday.js';
import { familyForTheme, FAMILIES, planBar } from '../src/core/harmonic-music.js';
import { buildWorldMeshes } from '../src/world/world-meshes.js';
import { mulberry32 } from '../src/core/rng.js';

function poolBox(depth = 2.4) {
  const level = createLevel({ theme: 'pool', w: 16, h: 16, height: 5 });
  for (let z = 1; z < 15; z++) for (let x = 1; x < 15; x++) level.tiles[z * 16 + x] = TILE.FLOOR;
  const cells = [];
  for (let z = 4; z <= 11; z++) for (let x = 4; x <= 11; x++) {
    level.tiles[z * 16 + x] = TILE.WATER;
    cells.push(z * 16 + x);
  }
  fillZone(level, 'depth', cells, depth);
  return level;
}

describe('klatrebare bassengstiger (pool-ladders)', () => {
  it('plasserer stiger langs dype bassengkanter og tilpasser dybden etter vannet foran', () => {
    const level = poolBox(2.4);
    const placed = addPoolLadders(level, mulberry32(7));
    expect(placed).toBeGreaterThanOrEqual(1);
    const ladder = level.objects.find((o) => o.id === 'swimladder');
    expect(ladder).toBeTruthy();
    expect(swimLadderDepth(level, ladder)).toBeCloseTo(2.4, 1);

    const pose = swimLadderPose(level, ladder);
    // Fra vannet, vendt mot kanten: innen rekkevidde (down = false).
    const inPool = { x: pose.climbX, z: pose.climbZ, floorY: -2.4, yaw: Math.atan2(pose.dx, pose.dz) };
    expect(nearSwimLadder(level, inPool)?.down).toBe(false);
    // Fra dekket, vendt mot vannet: innen rekkevidde (down = true).
    const onDeck = { x: ladder.x + 0.5, z: ladder.z + 0.5, floorY: 0, yaw: Math.atan2(-pose.dx, -pose.dz) };
    expect(nearSwimLadder(level, onDeck)?.down).toBe(true);
  });
});

describe('fri dykking og undervannspassasjer (dive)', () => {
  it('lar spilleren dykke i dype bassenger, hindrer dykking i grunne, og svømmer under nedsenkede vegger', () => {
    const shallow = poolBox(0.8);
    expect(canDiveAt(shallow, 7.5, 7.5, -0.8)).toBe(false);

    const deep = poolBox(2.6);
    deep.diveCeilings = [{ x0: 7, z0: 4, x1: 8, z1: 11, y: -0.65 }];
    expect(canDiveAt(deep, 5.5, 7.5, -2.6)).toBe(true);
    expect(headAt(deep, 7.5, 7.5, -1.8)).toBeCloseTo(-0.65, 2);
    expect(canSurfaceAt(deep, 7.5, 7.5)).toBe(false);
    expect(canSurfaceAt(deep, 10.5, 7.5)).toBe(true);

    const theme = getTheme('pool');
    const w = new Walker();
    w.reset(deep, { x: 5.5, z: 7.5, a: -Math.PI / 2 }); // vendt mot +x (øst)
    // Uten å dykke: skilleveggen ved x = 7 stenger i vannflaten.
    const surfaceIn = { forward: 1, strafe: 0, running: false, jumping: false, diving: false, consumeLook: () => [0, 0] };
    for (let k = 0; k < 60; k++) w.update(1 / 30, surfaceIn, deep, theme);
    expect(w.x).toBeLessThan(7.05);

    // Med C (dykking): dykker ned og svømmer rett under veggen (x = 7..8) til østsiden (x > 9).
    const diveIn = { forward: 1, strafe: 0, running: false, jumping: false, diving: true, consumeLook: () => [0, 0] };
    for (let k = 0; k < 25; k++) w.update(1 / 30, diveIn, deep, theme);
    expect(w.diving).toBe(true);
    expect(w.diveEye).toBeLessThan(-1.0);
    const swimIn = { forward: 1, strafe: 0, running: false, jumping: false, diving: false, consumeLook: () => [0, 0] };
    for (let k = 0; k < 120; k++) w.update(1 / 30, swimIn, deep, theme);
    expect(w.x).toBeGreaterThan(9.2);

    // Stiger opp til overflaten igjen med Space når overflaten er fri.
    const upIn = { forward: 0, strafe: 0, running: false, jumping: true, diving: false, consumeLook: () => [0, 0] };
    for (let k = 0; k < 60; k++) w.update(1 / 30, upIn, deep, theme);
    expect(w.diving).toBe(false);
    expect(w.diveEye).toBeGreaterThanOrEqual(DIVE.SURFACE_EYE - 0.1);
  });

  it('nivå 26 (badelandet) har undervannstunnel med nedsenket vegg, bunnlys og bassengstiger', () => {
    const wp = waterparkLevel(() => 0.5, 'My Name to the Water');
    const { TUNNEL } = WATERPARK;
    expect(diveCeilingAt(wp, TUNNEL.x0 + 1, TUNNEL.z0 + 2)).toBeCloseTo(TUNNEL.y, 2);
    expect(wp.objects.filter((o) => o.id === 'swimladder').length).toBeGreaterThanOrEqual(4);
    expect(wp.objects.filter((o) => o.id === 'basinlight').length).toBeGreaterThanOrEqual(3);
    const { meshes } = buildWorldMeshes(wp);
    expect(meshes.wall.vertexCount).toBeGreaterThan(0);
    expect(meshes.basin.vertexCount).toBeGreaterThan(0);
  });

  it('nivå 55 (Behind the Pool Glass) viser Pool Day-hallen bak en sammenhengende glassvegg', () => {
    const lv = poolDayOverlookLevel(() => 0.5, 'Behind the Pool Glass');
    expect(lv.theme).toBe('poolday');
    expect(lv.view).toBe('alpine');
    expect(lv.objects.filter((o) => o.id === 'glasswall').length).toBeGreaterThanOrEqual(10);
    expect(lv.objects.filter((o) => o.id === 'duck').length).toBeGreaterThanOrEqual(8);
    expect(lv.objects.some((o) => o.id === 'duckbelt')).toBe(true);
    expect(lv.objects.some((o) => o.id === 'controldesk')).toBe(true);
    expect(lv.objects.some((o) => o.id === 'swimladder')).toBe(true);
    expect(lv.slides.length).toBe(1);
    const { meshes } = buildWorldMeshes(lv);
    expect(meshes.shopGlass.vertexCount).toBeGreaterThan(0);
  });

  it('generert musikk har distinkte klangfamilier etter tema med ulike mønstre og stemmer', () => {
    expect(familyForTheme('playroom')).toBe('playroom');
    expect(familyForTheme('arcade')).toBe('arcade');
    expect(familyForTheme('library')).toBe('library');
    expect(familyForTheme('school')).toBe('school');
    expect(familyForTheme('dunes')).toBe('dunes');
    expect(Object.keys(FAMILIES).length).toBeGreaterThanOrEqual(13);
    expect(planBar('playroom', 2).events.some((e) => e.voice === 'musicbox')).toBe(true);
    expect(planBar('arcade', 2).events.some((e) => e.voice === 'synth')).toBe(true);
    expect(planBar('city', 0).events.some((e) => e.voice === 'drone')).toBe(true);
  });
});
