// Fem av utsiktsnivåene i andre halvdel av Noclip (52, 65, 66, 70, 94):
// (51, 55, 57, 60, 73, 80 er erstattet av skreddersydde bakkenivå-rom i gen/craft-levels-a/b.js;
// 56, 75, 77, 79, 85, 88, 91, 93, 95 og 98 er i betongbyen i gen/city-levels.js). Ren logikk (ingen three.js).
import { TILE, LIGHT } from '../core/level.js';
import { FINISH } from '../core/finishes.js';
import { buildOverlook, safeAdd, fillWater, paintBelow, rimLeds } from './overlook-kit.js';

export const OVERLOOK_B = {
  // 52 (pool:deep) – Avgrunnsbassenget (brev 52): høy utsikts-pir over et gigantisk midnattsbasseng med turkis glød og flytende ringer/and.
  52(rand, name, opts) {
    const { level, box: b } = buildOverlook({
      theme: 'pool', variant: 'deep', shape: 'pier', w: 76, h: 46, floor: 5.5, height: 13.0,
      fog: 0.26, bright: 1.0, hang: 4.0, waves: 3, poolGlow: '#1ca8c8', hallLamp: 8, ...opts, name,
    });
    fillWater(level, b.bx0 - 1, b.z0 + 3, b.bx1 + 1, b.z1 - 1, 28);
    for (const [dx, dz] of [[-14, -4], [14, -4], [-14, 10], [14, 10]]) {
      level.tiles[(b.cz + dz) * level.w + (b.cx + dx)] = TILE.PILLAR;
    }
    for (let k = 0; k < 5; k++) {
      safeAdd(level, { id: k % 2 ? 'ringpink' : 'ringyellow', x: b.cx + k * 3 - 6, z: b.cz + 10, rot: 0, vista: { kind: 'bob', phase: k * 1.25 } });
    }
    safeAdd(level, { id: 'dryduck', x: b.cx, z: b.cz + 13, rot: 0, vista: { kind: 'bob', phase: 0.5 } });
    return level;
  },

  // 65 (playroom:neon) – Den pustende ventilen (brev 65): mørk hall rundt et sterilt flis-senter med glødende sjakt og duppende baller.
  65(rand, name, opts) {
    const { level, box: b } = buildOverlook({ theme: 'playroom', variant: 'neon', shape: 'ring', w: 62, h: 40, floor: 4.5, height: 10.0, fog: 0.3, bright: 1.05, hallLamp: 8, ...opts, name });
    paintBelow(level, b.cx - 6, b.cz - 6, b.cx + 6, b.cz + 6, FINISH.TILES);
    rimLeds(level, b.x0, b.z0, b.x1, b.z1, 4);
    fillWater(level, b.cx - 3, b.cz - 3, b.cx + 3, b.cz + 3, 22);
    level.poolGlow = '#64d2ff';
    level.waves = 2;
    for (const [dx, dz] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) {
      safeAdd(level, { id: 'stanchion', x: b.cx + dx, z: b.cz + dz, rot: 0 });
    }
    for (let k = 0; k < 4; k++) {
      safeAdd(level, { id: 'playball', x: b.cx + (k % 2 ? 1 : -1), z: b.cz + (k < 2 ? -1 : 1), rot: 0, vista: { kind: 'bob', phase: k * 1.57 } });
    }
    return level;
  },

  // 66 (ward:old) – Operasjonsamfiet: klassisk observasjonsgalleri over et nedsenket sykehusrom med operasjonsbord og traller.
  66(rand, name, opts) {
    const { level, box: b } = buildOverlook({ theme: 'ward', variant: 'old', shape: 'north', w: 66, h: 40, floor: 4.5, height: 10.0, fog: 0.24, bright: 1.15, ...opts, name });
    paintBelow(level, b.bx0, b.bz0, b.bx1, b.bz1, FINISH.TILES);
    safeAdd(level, { id: 'ortable', x: b.cx, z: b.cz + 3, rot: 0 });
    safeAdd(level, { id: 'surgicallamp', x: b.cx, z: b.cz + 3, rot: 0 });
    level.lights[(b.cz + 3) * level.w + b.cx] = LIGHT.ON;
    for (const x of [b.bx0 + 6, b.bx0 + 12, b.bx1 - 12, b.bx1 - 6]) {
      safeAdd(level, { id: 'hospitalbed', x, z: b.bz1 - 4, rot: 2 });
      safeAdd(level, { id: 'medicaltrolley', x: x + 2, z: b.bz1 - 8, rot: 0 });
    }
    return level;
  },

  // 70 (hotel:night) – Tusentrinn-kløften (brev 70): smal høy hylle langs en 13 m høy natthotell-kløft med glødende gulvlamper og tomme lenestoler.
  70(rand, name, opts) {
    const { level, box: b } = buildOverlook({ theme: 'hotel', variant: 'night', shape: 'canyon', w: 80, h: 42, floor: 6.0, height: 13.5, fog: 0.26, bright: 1.05, hallLamp: 8, ...opts, name });
    for (let x = b.bx0 + 5; x <= b.bx1 - 5; x += 8) {
      level.tiles[(b.cz + 2) * level.w + x] = TILE.PILLAR;
      safeAdd(level, { id: 'homelamp', x: x + 2, z: b.cz + 5, rot: 0 });
      safeAdd(level, { id: 'classicarmchair', x: x + 2, z: b.cz + 8, rot: 2 });
    }
    return level;
  },

  // 94 (playroom:blank) – Det hvite rommet under (brev 94): nesten tomt, kritthvitt lekerom med én enslig stol midt på gulvet.
  94(rand, name, opts) {
    const { level, box: b } = buildOverlook({ theme: 'playroom', variant: 'blank', shape: 'ring', w: 62, h: 38, floor: 5.0, height: 10.5, fog: 0.18, bright: 1.3, ...opts, name });
    paintBelow(level, b.bx0, b.bz0, b.bx1, b.bz1, FINISH.TILES);
    safeAdd(level, { id: 'woodenchair', x: b.cx - 3, z: b.cz, rot: 1 });
    return level;
  },
};
