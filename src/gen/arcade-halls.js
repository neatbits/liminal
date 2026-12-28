// Arkadehallene i Noclip (gen/craft-levels-b.js): 60 (hele gulvet i gang, for ingen) og 73 (premiehvelvet). Lyset kommer fra
// maskinene og neonet, ikke fra hvite lamper i taket. Ren logikk.
import { LIGHT } from '../core/level.js';
import { FINISH } from '../core/finishes.js';
import { craftLevel, carve, put } from './craft-kit.js';
import { rimLeds, facing } from './overlook-kit.js';
import { trimHall } from './hall-trim.js';

/** 60: øyer av maskiner rygg mot rygg, airhockey og neonringer i midtgangen, kulebaner i nord og premieveggen ved utgangen. */
export function arcadeFloor(rand, name, opts) {
  const { level, cz, x0, x1 } = craftLevel({ theme: 'arcade', variant: 'retro', w: 60, h: 32, height: 4.8, fog: 0.2, bright: 1.8, name, ...opts });
  const [z0, z1] = [3, level.h - 4];
  carve(level, [x0, z0, x1, z1], { ceil: 48, finish: FINISH.ARCADE, lamp: 0 });
  rimLeds(level, x0, z0 - 1, x1, z1 + 1, 2);
  const add = (id, u, z, rot = 0, more = {}) => put(level, { id, x: x0 + u, z, rot, ...more });

  // Øyene: to rader rygg mot rygg på hver side, med tverrganger. Flipperspill innimellom.
  for (const z of [cz - 7, cz + 6]) {
    for (let u = 5; u <= 38; u++) {
      if (u % 9 >= 7) continue;
      const id = (u + z) % 9 === 2 ? 'pinball' : 'arcade2';
      add(id, u, z, 2);
      add(id, u, z + 1, 0);
    }
  }
  // Kulebanene i nord, og maskiner langs resten av veggene.
  for (let u = 14; u <= 24; u += 1) if (u !== 19) add('skeeball', u, z0, 0, { v: u % 4 });
  for (const [k, u] of [15, 17, 21, 23].entries()) add('arcball', u, z0 + 2, 0, { v: k });
  for (let u = 3; u <= 38; u += 1) {
    if (u < 12 || u > 27) add('arcade2', u, z0, 0);
    if (u % 12 < 10) add('arcade2', u, z1, 2);
  }
  // Midtgangen: airhockey, klomaskiner og ringene i taket.
  for (const u of [11, 20, 29]) add('airhockey', u, cz + (u === 20 ? 2 : -2), 0);
  for (const [u, dz] of [[15, 3], [16, 3], [25, -3], [26, -3]]) add('clawmachine', u, cz + dz, dz > 0 ? 2 : 0);
  for (let u = 6, n = 0; u <= 40; u += 7, n++) add('neonring', u, cz, 0, { v: n % 4 });
  for (let u = 9, n = 1; u <= 37; u += 7, n++) for (const z of [cz - 10, cz + 10]) add('neonring', u, z, 0, { v: (n + z) % 4 }); // over gangene ved veggene
  add('tokenmachine', 3, cz - 5, 3);
  add('tokenmachine', 4, cz + 5, 3);
  // Premiene ved utgangen, bak en disk.
  for (const z of [5, 7, 9]) add('prizewall', x1 - x0, z, 1, { v: z % 2 });
  add('counter', x1 - x0 - 3, 7, 1);
  add('popcorn', x1 - x0, z1 - 4, 1);
  add('soda', x1 - x0, z1 - 2, 1);
  add('soda', x1 - x0, z1 - 1, 1);
  neonWalls(level, [x0, z0, x1, z1], 6);
  for (const u of [2, 41]) level.lights[cz * level.w + x0 + u] = LIGHT.ON; // ved inngangen og utgangen
  trimHall(level, [x0, z0, x1, z1], { from: 9, step: 7, pilasters: false });
  return level;
}

/** Neonformer langs langveggene, hver `step` rute. */
function neonWalls(level, [x0, z0, x1, z1], step, lift = 0) {
  for (let x = x0 + 3, n = 0; x <= x1 - 2; x += step, n++) {
    put(level, { id: 'neonwave', x, z: z0, rot: 0, v: n % 4, ...(lift ? { lift } : {}) });
    put(level, { id: 'neonwave', x: x + (step >> 1), z: z1, rot: 2, v: (n + 2) % 4, ...(lift ? { lift } : {}) });
  }
}

/** 73: den mørke arkaden inn til ringen av maskiner rundt gummianda på bordet, med premieveggen bak som et alter. */
export function prizeVault(rand, name, opts) {
  const { level, cz, x0, x1 } = craftLevel({ theme: 'arcade', variant: 'afterhours', w: 62, h: 36, height: 6.2, fog: 0.22, bright: 1.35, name, ...opts });
  const cx = level.w >> 1, [z0, z1] = [4, level.h - 5];
  carve(level, [x0, cz - 3, cx - 13, cz + 3], { ceil: 40, finish: FINISH.ARCADE, lamp: 6 });
  carve(level, [cx - 12, z0, cx + 12, z1], { ceil: 62, finish: FINISH.ARCADE, lamp: 0 });
  carve(level, [cx + 13, cz - 3, x1, cz + 3], { ceil: 40, finish: FINISH.ARCADE, lamp: 6 });
  rimLeds(level, cx - 12, z0 - 1, cx + 12, z1 + 1, 5);
  level.lights[cz * level.w + cx] = LIGHT.ON;
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2;
    const [x, z] = [Math.round(cx + Math.cos(a) * 9), Math.round(cz + Math.sin(a) * 8)];
    if (Math.abs(z - cz) <= 2) continue; // fri ganglinje tvers gjennom
    put(level, { id: k % 3 === 0 ? 'clawmachine' : 'arcade2', x, z, rot: facing(cx - x, cz - z) });
  }
  // Alteret: premiene bak, anda på bordet foran, og neonringer over.
  for (const dx of [-2, 0, 2]) put(level, { id: 'prizewall', x: cx + dx, z: cz + 5, rot: 2, v: dx ? 1 : 0 });
  put(level, { id: 'displaytable', x: cx, z: cz + 3, rot: 0 });
  put(level, { id: 'dryduck', x: cx, z: cz + 3, rot: 2, scale: 1.4 });
  for (const [dx, dz, v] of [[0, 2, 0], [-6, 0, 3], [6, 0, 1], [0, -6, 1], [-6, 8, 2], [6, 8, 0]]) put(level, { id: 'neonring', x: cx + dx, z: cz + dz, rot: 0, v });
  neonWalls(level, [cx - 11, z0, cx + 11, z1], 5);
  for (let x = x0 + 2, n = 0; x <= x1 - 2; x += 4, n++) {
    if (Math.abs(x - cx) < 15) continue;
    put(level, { id: 'neonwave', x, z: cz - 3, rot: 0, v: n % 4, lift: 1.3 });
    put(level, { id: 'arcade2', x, z: cz + 3, rot: 2 });
  }
  return level;
}
