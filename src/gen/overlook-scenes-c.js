// Karantenesiloen (53), utsiktsnivået med den låste døren i Noclip
// (25, 84, 92 er erstattet av skreddersydde bakkenivå-rom i gen/craft-levels-a/b.js; 38, 56, 75, 77 og 93 er i byen, gen/city-levels.js). Ren logikk (ingen three.js).
import { LIGHT } from '../core/level.js';
import { FINISH } from '../core/finishes.js';
import { buildOverlook, safeAdd, fillWater, addBlock, paintBelow, addLockRoom, facing } from './overlook-kit.js';

export const OVERLOOK_C = {
  // 53 (ward:sterile) – Karantenesiloen (LOCK): tvillingbro over to dype sjakter — én isolasjonsseng i vest, ett glødende rensebasseng i øst.
  53(rand, name, opts) {
    const { level, box: b } = buildOverlook({ theme: 'ward', variant: 'sterile', shape: 'twinbridge', w: 68, h: 42, floor: 5.0, height: 11.0, fog: 0.22, bright: 1.2, ...opts, name });
    addLockRoom(level, b.bx0 + 3, b.z0 + 3, 'north', 50);
    paintBelow(level, b.bx0, b.bz0, b.cx - 2, b.bz1, FINISH.TILES);
    const wx = Math.floor((b.bx0 + b.cx - 2) / 2);
    safeAdd(level, { id: 'hospitalbed', x: wx, z: b.cz + 3, rot: 0 });
    safeAdd(level, { id: 'surgicallamp', x: wx, z: b.cz + 3, rot: 0 });
    level.lights[(b.cz + 3) * level.w + wx] = LIGHT.ON;
    for (const [dx, dz] of [[-4, 0], [4, 0], [0, -4], [0, 4]]) {
      safeAdd(level, { id: 'medicaltrolley', x: wx + dx, z: b.cz + 3 + dz, rot: facing(-dx, -dz) });
    }
    fillWater(level, b.cx + 2, b.bz0, b.bx1, b.bz1, 20);
    level.poolGlow = '#44d0c8';
    level.waves = 2;
    const ex = Math.floor((b.cx + 2 + b.bx1) / 2);
    addBlock(level, ex - 2, b.cz - 2, ex + 2, b.cz + 2, 4);
    safeAdd(level, { id: 'woodenchair', x: ex, z: b.cz, rot: 3 });
    safeAdd(level, { id: 'homelamp', x: ex + 1, z: b.cz - 1, rot: 0 });
    return level;
  },
};
