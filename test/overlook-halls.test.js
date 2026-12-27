// Salene under utsiktsnivåene i Noclip (gen/overlook-scenes-*.js) og gjenstandene i dem (core/object-catalog-halls.js): hver sal er sitt
// eget sted, alt det handler om står der, eskene følger båndene, og vingene på mølla går om navet.
import { describe, expect, it } from 'vitest';
import { createLevel, TILE, LIGHT } from '../src/core/level.js';
import { floorAt } from '../src/core/heights.js';
import { glowSources, objectPose, OBJECTS } from '../src/core/objects.js';
import { HALL_OBJECTS } from '../src/core/object-catalog-halls.js';
import { railSides } from '../src/core/railings.js';
import { staysPut } from '../src/core/loose-props.js';
import { BASIN, BELTS } from '../src/gen/overlook-scenes-b.js';
import { TIERS } from '../src/gen/overlook-scenes-c.js';
import { makeZone } from '../src/gen/zones.js';
import { buildProp, propKey } from '../src/world/props.js';
import { beltPoint, turnWheel } from '../src/world/vista-motion.js';

const levels = new Map();
const zone = (depth) => levels.get(depth) ?? levels.set(depth, makeZone({ index: depth - 1, letter: depth - 1 }).level).get(depth);
const of = (level, id) => level.objects.filter((o) => o.id === id);

describe('salene', () => {
  it('hver sal har det den handler om, og ingen av dem ligner', () => {
    const signature = { 47: ['divetower', 1], 52: ['basinlight', 12], 53: ['tierbench', 120], 65: ['gymvent', 1], 66: ['conveyor', 30], 70: ['balltable', 45], 94: ['golflane', 9] };
    for (const [depth, [id, n]] of Object.entries(signature)) {
      expect(of(zone(+depth), id).length, `nivå ${depth}: ${id}`).toBeGreaterThanOrEqual(n);
      for (const other of Object.keys(signature)) if (other !== depth) expect(of(zone(+other), id), `nivå ${other}: ${id}`).toHaveLength(0);
    }
  });

  it('52: bassenget i nord er tomt og dypt uten rekkverk rundt kanten, det i sør er fullt', () => {
    const level = zone(52);
    const [light] = of(level, 'basinlight');
    expect(floorAt(level, light.x, light.z)).toBe(0);
    let rim = 0;
    for (let z = 1; z < level.h - 1; z++) for (let x = 1; x < level.w - 1; x++) {
      if (floorAt(level, x, z) !== BASIN.DECK || level.tiles[z * level.w + x] !== TILE.FLOOR) continue;
      rim++;
      expect(railSides(level, x, z)).toHaveLength(0);
    }
    expect(rim).toBeGreaterThan(100);
    expect(level.tiles.filter((t) => t === TILE.WATER).length).toBeGreaterThan(600);
  });

  it('53: benkene stiger utover og ser mot bordet', () => {
    const level = zone(53), [table] = of(level, 'ortable');
    const heights = new Set(of(level, 'tierbench').map((o) => floorAt(level, o.x, o.z)));
    expect(heights.size).toBe(TIERS.N);
    const facing = [[0, 1], [-1, 0], [0, -1], [1, 0]]; // rot 0–3: sør, vest, nord, øst
    for (const o of of(level, 'tierbench')) {
      const [fx, fz] = facing[o.rot];
      expect(fx * (table.x - o.x) + fz * (table.z - o.z), `${o.x},${o.z}`).toBeGreaterThan(0);
    }
  });

  it('65: ballene ligger om risten, og lampene over den er slukket', () => {
    const level = zone(65), [vent] = of(level, 'gymvent'), balls = of(level, 'basketball');
    expect(balls.length).toBeGreaterThan(15);
    expect(balls.filter((o) => Math.hypot(o.x - vent.x, o.z - vent.z) < 6).length).toBeGreaterThan(balls.length / 2);
    const near = [...level.lights.keys()].filter((i) => level.lights[i] && Math.hypot((i % level.w) - vent.x, Math.floor(i / level.w) - vent.z) < 4);
    expect(near.length).toBeGreaterThan(0);
    for (const i of near) expect(level.lights[i]).toBe(LIGHT.BROKEN);
  });

  it('66: eskene ligger på båndet, og linjen deres går i skannere i begge ender', () => {
    const level = zone(66), moving = level.objects.filter((o) => o.vista?.kind === 'belt');
    expect(moving.length).toBeGreaterThan(12);
    for (const o of moving) {
      expect(objectPose(level, o).y, `${o.x},${o.z}`).toBeCloseTo(OBJECTS.conveyor.surface, 2);
      for (const [x, z] of [[o.vista.x0, o.vista.z0], [o.vista.x1, o.vista.z1]]) expect(of(level, 'conveyorgate').some((g) => g.x + 0.5 === x && g.z + 0.5 === z)).toBe(true);
    }
    expect(new Set(moving.map((o) => o.z)).size).toBe(BELTS.LANES.length);
  });
});

describe('gjenstandene', () => {
  it('har nøkkel, og målene i katalogen rommer dem', () => {
    const level = createLevel({ theme: 'hotel', w: 20, h: 20, height: 12 });
    level.tiles.fill(TILE.FLOOR);
    for (const [id, def] of Object.entries(HALL_OBJECTS)) expect(propKey(def, level, { id, x: 5, z: 5, rot: 0 }).split(':')[0]).toBe(def.build);
    // De uten lerret kan bygges i Node.
    for (const id of ['basinlight', 'poolladder', 'tierbench', 'theatrelamp', 'bleacher', 'gymvent', 'conveyor', 'conveyorgate', 'balltable', 'chandelier']) {
      const min = [Infinity, Infinity, Infinity], max = min.map((v) => -v);
      for (const part of buildProp(`${id}:0`)) {
        part.geometry.computeBoundingBox();
        ['x', 'y', 'z'].forEach((k, i) => { min[i] = Math.min(min[i], part.geometry.boundingBox.min[k]); max[i] = Math.max(max[i], part.geometry.boundingBox.max[k]); });
      }
      const [w, h, d] = HALL_OBJECTS[id].size;
      expect(max[0] - min[0], `${id} bredde`).toBeLessThanOrEqual(w + 0.06);
      expect(max[2] - min[2], `${id} dybde`).toBeLessThanOrEqual(d + 0.06);
      expect(max[1], `${id} høyde`).toBeLessThanOrEqual(h + 0.06);
      expect(min[1], `${id} bunn`).toBeGreaterThan(-0.03);
    }
  });

  it('lysekronen lyser som en søyle ned mot gulvet, og mølla tegnes ikke samlet med det som står stille', () => {
    const level = zone(70), lamp = glowSources(level).find((g) => g.power === HALL_OBJECTS.chandelier.glow);
    expect(lamp.low).toBeCloseTo(HALL_OBJECTS.chandelier.glowLow, 5);
    expect(lamp.y).toBeGreaterThan(lamp.low + 2);
    expect(staysPut({ id: 'golfmill' }, OBJECTS)).toBe(false);
    expect(staysPut({ id: 'golflane' }, OBJECTS)).toBe(true);
  });

  it('esken går i jevn fart og begynner på nytt, og navet på hjulet står stille', () => {
    const line = { x0: 10, z0: 4, x1: 0, z1: 4, speed: 0.5, phase: 2 };
    expect(beltPoint(line, 0)).toEqual([8, 4]);
    expect(beltPoint(line, 4)).toEqual([6, 4]);
    expect(beltPoint(line, 16)[0]).toBeCloseTo(10, 6);
    const at = { x: 0, y: 0, set(x, y) { this.x = x; this.y = y; } }, mesh = { rotation: { z: 0 }, position: at };
    for (let k = 0; k < 5; k++) turnWheel(mesh, { y: 2.35, speed: 0.55 }, 0.3);
    const a = mesh.rotation.z;
    expect(-Math.sin(a) * 2.35 + at.x).toBeCloseTo(0, 9);
    expect(Math.cos(a) * 2.35 + at.y).toBeCloseTo(2.35, 9);
  });
});
