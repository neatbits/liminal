import { describe, expect, it } from 'vitest';
import { generateLevel } from '../src/gen/index.js';
import { TILE } from '../src/core/level.js';
import { FINISH } from '../src/core/zones.js';
import { terrainAt, terrainCorner } from '../src/core/terrain.js';
import { meadowCover, COVER_RES } from '../src/world/meadow-cover.js';
import { microSurface } from '../src/world/props-microtex.js';
import { createLevel, TILE } from '../src/core/level.js';
import { FINISH } from '../src/core/finishes.js';
import { patchNoise, PATCH_SIZE } from '../src/world/meadow-patches.js';
import { groundHeight, buildOutdoorGround, GROUND_Y, BRINK } from '../src/world/outdoor-ground.js';
import { CITY_AROUND, cityAroundSpec } from '../src/world/city-around.js';
import { cityLayout } from '../src/world/flight-city.js';
import { buildWorldMeshes, packMeshes, presplit } from '../src/world/world-meshes.js';

const meadow = (seed) => generateLevel({ theme: 'meadow', w: 88, h: 72, seed });

describe('engen: runde åser, gress, blomster og åsene utenfor (gen/meadow.js, world/meadow-*.js, world/outdoor-ground.js)', () => {
  it('åsene er runde: nesten ingen skråninger er kappet av limitSlope (rette ramper), men åsene er der', { timeout: 60000 }, () => {
    for (const seed of [3, 8, 21]) {
      const level = meadow(seed);
      const c = (x, z) => terrainCorner(level, x, z);
      let [top, ramp, n] = [0, 0, 0];
      for (let z = 2; z < level.h - 2; z++) {
        for (let x = 2; x < level.w - 2; x++) {
          const v = [c(x - 1, z), c(x, z), c(x + 1, z), c(x, z - 1), c(x, z + 1)];
          if (v.some((a) => a === null)) continue;
          n++;
          top = Math.max(top, v[1]);
          if (Math.max(Math.abs(v[2] - v[0]), Math.abs(v[4] - v[3])) / 2 >= 0.24) ramp++; // like bratt som grensen: kappet
        }
      }
      expect(top, `frø ${seed}: åser`).toBeGreaterThan(1.5);
      expect(ramp / n, `frø ${seed}: kappet`).toBeLessThan(0.03);
    }
  });

  it('gresskartet: høyden er bakkens, gress i feltet, ikke på stien eller i husene; lyset er bakt der det er gress', () => {
    const level = meadow(5);
    const cover = meadowCover(level, null);
    const W = level.w * COVER_RES;
    const at = (x, z) => {
      const [i, j] = [Math.floor(x * COVER_RES), Math.floor(z * COVER_RES)];
      return cover.ground.subarray((j * W + i) * 4, (j * W + i) * 4 + 4);
    };
    let grass = 0;
    let path = 0;
    let wall = 0;
    for (let z = 2; z < level.h - 2; z++) {
      for (let x = 2; x < level.w - 2; x++) {
        const i = z * level.w + x;
        const g = at(x + 0.25, z + 0.25);
        const allPath = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dz]) => level.finish[i + dz * level.w + dx] === FINISH.TILES);
        if (level.tiles[i] === TILE.WALL) {
          expect(g[1]).toBe(0);
          wall++;
        } else if (allPath) {
          expect(g[1]).toBeLessThan(0.5);
          path++;
        } else if (level.tiles[i] === TILE.FLOOR && level.finish[i] !== FINISH.TILES && g[1] > 0.5) {
          expect(g[0]).toBeCloseTo(terrainAt(level, x + 0.25, z + 0.25), 4);
          grass++;
        }
      }
    }
    expect(grass).toBeGreaterThan(2000);
    expect(path).toBeGreaterThan(20);
    expect(wall).toBeGreaterThan(20);
    expect(cover.light.length).toBe(level.w * level.h * 4);
    expect(meadowCover(generateLevel({ theme: 'backrooms', w: 30, h: 30, seed: 1 }), null)).toBe(null);
  });

  it('kartene lages med flatene og følger med fra bakgrunnstråden som typede arrayer (world/world-meshes.js)', { timeout: 60000 }, () => {
    const transfer = [];
    const { cover } = packMeshes(presplit(buildWorldMeshes(meadow(5))), transfer);
    expect(cover.ground).toBeInstanceOf(Float32Array);
    expect(cover.light).toBeInstanceOf(Float32Array);
    expect(transfer).toContain(cover.ground.buffer);
    expect(Math.max(...cover.light)).toBeGreaterThan(0.2); // bakt dagslys
    expect(buildWorldMeshes(generateLevel({ theme: 'backrooms', w: 24, h: 24, seed: 1 })).cover).toBe(null);
  });

  it('flekkene er sømløse og like for samme frø', () => {
    const a = patchNoise(7);
    expect(Array.from(a)).toEqual(Array.from(patchNoise(7)));
    const px = (x, y, c) => a[(y * PATCH_SIZE + x) * 4 + c];
    for (let c = 0; c < 4; c++) {
      for (const y of [0, 17, 40]) expect(Math.abs(px(PATCH_SIZE - 1, y, c) - px(0, y, c))).toBeLessThan(24); // over skjøten
    }
  });

  it('bakken utenfor: flat inntil feltet, åser lenger ut, sammenhengende', () => {
    const rect = [1, 1, 87, 71];
    expect(groundHeight(0.5, 30, rect, 1)).toBe(GROUND_Y);
    expect(groundHeight(-0.5, 30, rect, 1)).toBeCloseTo(GROUND_Y, 2);
    let far = 0;
    for (let k = 0; k < 40; k++) far = Math.max(far, groundHeight(-200 - k * 7, k * 11, rect, 1));
    expect(far).toBeGreaterThan(4);
    for (const x of [-20, -90, -250]) expect(Math.abs(groundHeight(x, 10, rect, 1) - groundHeight(x - 0.5, 10, rect, 1))).toBeLessThan(0.2);
    const { groundFar } = buildOutdoorGround(meadow(5), null);
    expect(groundFar.vertexCount).toBeGreaterThan(1000);
  });

  it('med byen rundt: en ås reiser seg før byen, og husene står bak den, der bakken er under gatene', () => {
    const level = meadow(5);
    const rect = [1, 1, level.w - 1, level.h - 1];
    const G = CITY_AROUND.RING_GROUND;
    const h = (x, z) => groundHeight(x, z, rect, 1, 5, G);
    expect(h(0.5, 30)).toBe(GROUND_Y);
    // Kammen: høyere enn øyet langs hele åsen, på alle sider.
    for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      let top = -Infinity;
      for (let d = 60; d < 130; d += 1) top = Math.max(top, h(level.w / 2 + dx * (level.w / 2 + d), level.h / 2 + dz * (level.h / 2 + d)));
      expect(top).toBeGreaterThan(BRINK.HEIGHT * 0.75);
    }
    // Der husene står, er bakken under gatene (byens bakke tar over).
    const city = cityLayout(cityAroundSpec(level), [level.w, level.h]);
    const lots = city.boxes.filter((b) => b[6] === 0 && b[1] === G);
    expect(lots.length).toBeGreaterThan(100);
    for (const b of lots) for (const [x, z] of [[b[0], b[2]], [b[3], b[5]], [b[0], b[5]], [b[3], b[2]]]) expect(h(x, z), String(b)).toBeLessThan(G);
    for (let z = -150; z < 0; z += 3) expect(Math.abs(h(30, z) - h(30, z - 0.5)), String(z)).toBeLessThan(1.1); // bratt bak kammen, men uten sprang
  });

  it('innendørs FINISH.LAWN får eget rolig 3D-gresskart, og props-microtex gir teksturer for alle overflater', () => {
    const level = createLevel({ w: 12, h: 12, theme: 'hotel' });
    for (let z = 2; z < 10; z++) for (let x = 2; x < 10; x++) {
      level.tiles[z * 12 + x] = TILE.FLOOR;
      if (x >= 4 && x <= 7 && z >= 4 && z <= 7) level.finish[z * 12 + x] = FINISH.LAWN;
    }
    const cov = meadowCover(level, null);
    expect(cov?.indoor).toBe(true);
    const W = 12 * COVER_RES;
    expect(cov.ground[(11 * W + 11) * 4 + 1]).toBeGreaterThan(0.8); // midt på innendørs gress
    expect(cov.ground[(5 * W + 5) * 4 + 1]).toBe(0); // utenfor gresset
    for (const k of ['chrome', 'steel', 'brass', 'paint', 'wood', 'fabric', 'matte']) {
      const s = microSurface(k);
      expect(s.map.image.width).toBe(128);
      expect(s.arm.image.width).toBe(128);
    }
  });
});
