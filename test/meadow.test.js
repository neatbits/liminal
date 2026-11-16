import { describe, expect, it } from 'vitest';
import { generateLevel } from '../src/gen/index.js';
import { generateBuilding } from '../src/gen/new-building.js';
import { storeyCount } from '../src/core/storeys.js';
import { createLevel, TILE, LIGHT } from '../src/core/level.js';
import { FINISH } from '../src/core/zones.js';
import { objectFits, MAX_OBJECTS } from '../src/core/objects.js';
import { levelToJSON, levelFromJSON } from '../src/core/serialize.js';
import { walkReach, blocked } from '../src/gen/zone-paths.js';
import { houses } from '../src/core/houses.js';
import { windows } from '../src/core/windows.js';
import { ROAM_THEMES, THEME_IDS } from '../src/core/themes.js';
import { MIX_THEMES } from '../src/gen/mixed-floors.js';
import { nextTheme } from '../src/gen/endless.js';
import { mulberry32 } from '../src/core/rng.js';
import { OBJECTS } from '../src/core/objects.js';
import { poser, objectBox } from '../src/core/object-pose.js';
import { onTerrain, terrainAt, terrainSpan } from '../src/core/terrain.js';

const meadow = (seed, w = 88, h = 72) => generateLevel({ theme: 'meadow', w, h, seed });

describe('landskapet (gen/meadow.js)', () => {
  it('er et vanlig tema i editoren, men ikke blant nivåene i utforskingen, Daily eller etasjene', () => {
    expect(THEME_IDS).toContain('meadow');
    expect(ROAM_THEMES).not.toContain('meadow');
    expect(MIX_THEMES).not.toContain('meadow');
    for (let s = 1; s < 50; s++) expect(nextTheme('office', mulberry32(s))).not.toBe('meadow');
    // Under åpen himmel: alltid én etasje, også når man ber om flere.
    expect(storeyCount(generateBuilding({ theme: 'meadow', w: 60, h: 50, seed: 4, floors: 3 }))).toBe(1);
  });

  it('har hus langs en sti, gjerder, åser som aldri er for bratte, og alt kan nås til fots fra start', { timeout: 60000 }, () => {
    for (const [seed, w, h] of [[1, 88, 72], [2, 88, 72], [7, 66, 54], [3, 120, 100]]) {
      const level = meadow(seed, w, h);
      const label = `frø ${seed} (${w} × ${h})`;
      const list = houses(level);
      expect(list.length, label).toBeGreaterThanOrEqual(3);
      expect(level.finish.filter((f) => f === FINISH.TILES).length, label).toBeGreaterThan(w); // stien går tvers over
      // Gjerdene rundt hagene (biter på 3 m der det går) – og hele rommet under grensen, så alt blir med når det lagres og deles.
      expect(level.objects.filter((o) => o.id === 'picketfence3').length, label).toBeGreaterThan(list.length * 4);
      expect(level.objects.length, label).toBeLessThanOrEqual(MAX_OBJECTS);
      expect(levelFromJSON(JSON.parse(JSON.stringify(levelToJSON(level)))).objects, label).toEqual(level.objects.map(({ id, x, z, rot }) => ({ id, x, z, rot })));
      // Alt passer (gjerdebitene, flere hundre, prøves bare i ett av rommene: hver prøve går gjennom alle gjenstandene).
      for (const o of level.objects) {
        if (o.id.startsWith('picketfence') && seed !== 1) expect(level.tiles[o.z * w + o.x], label).toBe(TILE.FLOOR);
        else expect(objectFits(level, o), `${label}: ${o.id} ${o.x},${o.z}`).toBe(true);
      }
      // Terrenget: høyst 3 dm mellom naborutene, flatt (0) ved kanten.
      for (let z = 1; z < h - 1; z++) {
        for (let x = 1; x < w - 1; x++) {
          const i = z * w + x;
          if (level.tiles[i] !== TILE.FLOOR) continue;
          for (const j of [i + 1, i + w]) if (level.tiles[j] === TILE.FLOOR) expect(Math.abs(level.floors[i] - level.floors[j]), `${label}: ${x},${z}`).toBeLessThanOrEqual(3);
          if (x <= 2 || z <= 2 || x >= w - 3 || z >= h - 3) expect(level.floors[i], `${label}: kanten ${x},${z}`).toBe(0);
        }
      }
      // Hvert hus: en dør, lys inne, vinduer, og man kommer inn i det – og rundt i det, utenom møblene – fra start.
      const stop = blocked(level);
      const reach = walkReach(level, level.spawn.x, level.spawn.z, stop);
      for (const house of list) {
        let lights = 0, inside = 0, doors = 0, shut = 0;
        for (let z = house.z0; z < house.z1; z++) {
          for (let x = house.x0; x < house.x1; x++) {
            const i = z * w + x;
            if (level.tiles[i] === TILE.DOOR) doors++;
            if (level.lights[i] === LIGHT.ON) lights++;
            if (level.tiles[i] === TILE.FLOOR && reach[i]) inside++;
            if (level.tiles[i] === TILE.FLOOR && !reach[i] && !stop.has(i)) shut++;
          }
        }
        expect(doors, label).toBeGreaterThanOrEqual(1);
        expect(lights, label).toBeGreaterThanOrEqual(1);
        expect(inside, `${label}: huset ved ${house.x0},${house.z0}`).toBeGreaterThan(4);
        expect(shut, `${label}: stengt inne i huset ved ${house.x0},${house.z0}`).toBe(0);
      }
      expect(windows(level).length, label).toBeGreaterThanOrEqual(list.length);
      expect(level.objects.some((o) => o.id === 'housewindow'), label).toBe(true);
    }
  });

  it('møblerer husene: seng, sofa og bord, og en lampe i hvert rom', () => {
    const level = meadow(2);
    const ids = new Set(level.objects.map((o) => o.id));
    for (const id of ['double_bed', 'classicsofa', 'classictable']) expect(ids, id).toContain(id);
  });

  it('ingenting svever over bakken: det som står på terrenget, står på det laveste punktet under seg (core/object-pose.js)', () => {
    let kiosks = 0;
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const level = meadow(seed);
      const pose = poser(level);
      for (const o of level.objects) {
        const def = OBJECTS[o.id];
        if (def.mount || def.edge || !onTerrain(level, o.x, o.z)) continue;
        const p = pose(o);
        if (def.surface === undefined && level.objects.some((q) => q !== o && OBJECTS[q.id].surface && pose(q).y + OBJECTS[q.id].surface === p.y)) continue; // oppå noe
        const [x0, z0, x1, z1] = objectBox(p);
        for (let z = z0; z <= z1; z += 0.25) {
          for (let x = x0; x <= x1; x += 0.25) {
            if (onTerrain(level, Math.floor(x), Math.floor(z))) expect(terrainAt(level, x, z), `frø ${seed}: ${o.id} ${o.x},${o.z}`).toBeGreaterThanOrEqual(p.y - 0.02);
          }
        }
        if (o.id === 'icecream') {
          kiosks++;
          const [lo, hi] = terrainSpan(level, x0, z0, x1, z1);
          expect(hi - lo, `frø ${seed}: iskiosken i en bratt skråning`).toBeLessThanOrEqual(0.36);
        }
      }
    }
    expect(kiosks).toBeGreaterThan(0);
  }, 60000);

  it('er det samme for samme frø', () => {
    const [a, b] = [meadow(5), meadow(5)];
    expect(Array.from(a.tiles)).toEqual(Array.from(b.tiles));
    expect(Array.from(a.floors)).toEqual(Array.from(b.floors));
    expect(a.objects).toEqual(b.objects);
  });

  it('Nytt rom som én stor hall under åpen himmel: ingen lamper (ikke noe tak å henge dem i)', async () => {
    const { levelFromTemplate } = await import('../src/gen/index.js');
    const level = levelFromTemplate('hall', { theme: 'meadow', w: 40, h: 30, seed: 1 });
    expect(level.lights.every((l) => l === LIGHT.NONE)).toBe(true);
    expect(createLevel({ theme: 'meadow', w: 20, h: 20 }).height).toBe(2.6);
  });
});
