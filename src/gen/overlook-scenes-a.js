// Tre av utsiktsnivåene i første halvdel av Noclip (21, 32, 47):
// (13, 15, 17, 23, 31, 37 er erstattet av skreddersydde bakkenivå-rom i gen/craft-levels-a.js;
// 22, 33, 34, 38 og 44 er i betongbyen i gen/city-levels.js). Ren logikk (ingen three.js).
import { TILE } from '../core/level.js';
import { buildOverlook, safeAdd, fillWater } from './overlook-kit.js';

export const OVERLOOK_A = {
  // 21 (library) – Den mørke lesesalen (brev 21): ringer av bokhyller og grønne arkivlamper nede i salen.
  21(rand, name, opts) {
    const { level, box: b } = buildOverlook({ theme: 'library', shape: 'ring', w: 66, h: 42, floor: 4.5, height: 10.0, fog: 0.26, bright: 1.05, hallLamp: 7, ...opts, name });
    for (let x = b.bx0 + 3; x <= b.bx1 - 3; x += 6) {
      safeAdd(level, { id: 'librarybookcase', x, z: b.bz0 + 2, rot: 0 });
      safeAdd(level, { id: 'librarybookcase', x, z: b.bz1 - 2, rot: 2 });
    }
    for (const dx of [-8, 0, 8]) {
      safeAdd(level, { id: 'librarytable', x: b.cx + dx, z: b.cz, rot: 0 });
      safeAdd(level, { id: 'bankerslamp', x: b.cx + dx, z: b.cz, rot: 0 });
      safeAdd(level, { id: 'librarychair', x: b.cx + dx, z: b.cz + 2, rot: 2 });
      safeAdd(level, { id: 'librarychair', x: b.cx + dx, z: b.cz - 2, rot: 0 });
    }
    return level;
  },

  // 32 (hotel:late) – Den tomme festsalen under: høy søyle-himmelgang over lange konferansebord dekket for hundre fraværende gjester.
  32(rand, name, opts) {
    const { level, box: b } = buildOverlook({ theme: 'hotel', variant: 'late', shape: 'colonnade', w: 76, h: 44, floor: 5.5, height: 12.5, fog: 0.22, ...opts, name });
    for (const z of [b.z0 + 8, b.z1 - 8]) {
      for (let x = b.bx0 + 5; x <= b.bx1 - 5; x += 5) {
        safeAdd(level, { id: 'classictable', x, z, rot: 0 });
        safeAdd(level, { id: 'tablelamplit', x, z, rot: 0 });
        safeAdd(level, { id: 'cafechair', x, z: z - 2, rot: 0 });
        safeAdd(level, { id: 'cafechair', x, z: z + 2, rot: 2 });
      }
    }
    return level;
  },

  // 47 (pool:cathedral) – Stormbassenget: høy Poolrooms-balkong over VILLE kryssbølger (Wildness) med en forlatt fiskebåt som stamper i bølgene.
  47(rand, name, opts) {
    const { level, box: b } = buildOverlook({
      theme: 'pool', variant: 'cathedral', shape: 'north', w: 72, h: 44, floor: 4.8, height: 12.0,
      fog: 0.22, bright: 1.25, hang: 4.0, waves: 4, wildWaves: true, poolGlow: '#3ec4d6', hallLamp: 6, ...opts, name,
    });
    fillWater(level, b.bx0 - 1, b.bz0 - 1, b.bx1 + 1, b.z1 - 1, 24);
    for (let x = b.bx0 + 4; x <= b.bx1 - 4; x += 8) {
      level.tiles[(b.z1 - 3) * level.w + x] = TILE.PILLAR;
    }
    safeAdd(level, {
      id: 'boat', x: b.cx, z: b.cz + 6, rot: 1, scale: 0.72,
      vista: { kind: 'bob', baseY: -0.62, phase: 0.8 },
    });
    safeAdd(level, { id: 'ringpink', x: b.cx - 10, z: b.cz + 1, rot: 0, vista: { kind: 'bob', phase: 0.4 } });
    safeAdd(level, { id: 'ringyellow', x: b.cx + 11, z: b.cz + 10, rot: 0, vista: { kind: 'bob', phase: 2.1 } });
    safeAdd(level, { id: 'dryduck', x: b.cx - 3, z: b.cz + 11, rot: 0, vista: { kind: 'bob', phase: 3.2 } });
    return level;
  },
};
