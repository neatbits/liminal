// Tre av utsiktsnivåene i andre halvdel av Noclip: operasjonssalen med den låste døren (53), ballsalen (70) og minigolfen (94).
// Gjenstandene er i core/object-catalog-halls.js. Ren logikk (ingen three.js).
import { LIGHT } from '../core/level.js';
import { FINISH } from '../core/finishes.js';
import { attachBridge, makeBowBalcony, makeRibbonBridge } from '../core/curved-bridges.js';
import { buildOverlook, safeAdd, addBlock, paintBelow, addLockRoom, facing } from './overlook-kit.js';
import { trimHall } from './hall-trim.js';

/** Trinnene på 53: gulvet midt i er ±HALF ruter, hvert trinn er DEEP ruter og RISE dm høyt. */
export const TIERS = { HALF: [7, 5], N: 5, DEEP: 2, RISE: 4 };

export const OVERLOOK_C = {
  // 53 (ward:sterile) – Operasjonssalen (LOCK; brev 53: «To whoever's next»). Galleriet går rundt et amfi av tomme benker, og nederst står
  // bordet klart under den store lampen.
  53(rand, name, opts) {
    const { level, box: b } = buildOverlook({ theme: 'ward', variant: 'sterile', shape: 'ring', w: 68, h: 42, floor: 5.0, height: 11.0, fog: 0.18, bright: 1.45, hallLamp: 0, ...opts, name });
    const { HALF: [hx, hz], N, DEEP, RISE } = TIERS;
    paintBelow(level, b.x0, b.z0, b.x1, b.z1, FINISH.TILES);
    addBlock(level, b.x0, b.z0, b.x1, b.z1, N * RISE);
    for (let k = N - 1; k >= 0; k--) addBlock(level, b.cx - hx - k * DEEP, b.cz - hz - k * DEEP, b.cx + hx + k * DEEP, b.cz + hz + k * DEEP, k * RISE);
    addLockRoom(level, b.x0 + 7, b.z0 + 3, 'north', 50);
    // Benkene bakerst på hvert trinn, med en gang ned midt på hver side.
    for (let k = 1; k <= N; k++) {
      const [ex, ez] = [hx + k * DEEP, hz + k * DEEP];
      for (let d = 2; d <= ex - 2; d += 2) for (const s of [-1, 1]) for (const e of [-1, 1]) safeAdd(level, { id: 'tierbench', x: b.cx + s * d, z: b.cz + e * ez, rot: e < 0 ? 0 : 2 });
      for (let d = 2; d <= ez - 2; d += 2) for (const s of [-1, 1]) for (const e of [-1, 1]) safeAdd(level, { id: 'tierbench', x: b.cx + e * ex, z: b.cz + s * d, rot: facing(-e, 0) });
    }
    // Bordet, lampen, og alt som er lagt klart.
    const [x, z] = [b.cx, b.cz];
    for (const [id, dx, dz, rot] of [['ortable', 0, 0, 0], ['theatrelamp', 0, 0, 0], ['medicaltrolley', -2, 0, 3], ['medicaltrolley', 2, 1, 1], ['ivstand', 1, -2, 0], ['ventilator', -2, -2, 0], ['computercart', 3, -2, 0],
      ['stool', -1, 2, 2], ['medicalcabinet', -5, -4, 0], ['medicalcabinet', -3, -4, 0], ['medicalscreen', 5, -3, 0], ['gurney', 5, 2, 1], ['mopbucket', -6, 4, 0]]) safeAdd(level, { id, x: x + dx, z: z + dz, rot });
    // Lyset over bordet, og noen få lamper over benkene, så radene synes uten at de tar oppmerksomheten.
    for (const [dx, dz] of [[-4, 0], [4, 0], [0, -4], [0, 4], [-14, -9], [14, -9], [-14, 9], [14, 9], [-7, -11], [7, -11], [-7, 11], [7, 11], [-17, 0], [17, 0], [-21, -13], [21, -13], [-21, 13], [21, 13], [-12, 15], [0, 15], [12, 15], [0, -15], [12, -15]]) {
      const i = (z + dz) * level.w + x + dx;
      if (level.below[i]) level.lights[i] = LIGHT.ON;
    }
    trimHall(level, [b.x0, b.z0, b.x1, b.z1], { from: 6, step: 8 });
    return level;
  },

  // 70 (hotel:night) – Ballsalen (brev 70: tolv hundre skritt). Tre buede balkonger over et dansegulv: bordene er dekket, stearinlysene brenner,
  // og på scenen står en mikrofon ingen har gått bort til.
  70(rand, name, opts) {
    const { level, box: b } = buildOverlook({
      theme: 'hotel', variant: 'night', w: 80, h: 42, floor: 6.0, height: 13.5, hallLamp: 0,
      shape: (x, z, { z0 }) => z < z0 + 3,
      fog: 0.18, bright: 1.75, ...opts, name,
    });
    for (const d of [-18, 0, 18]) {
      attachBridge(level, makeBowBalcony({
        y: 6.0, thickness: 0.48, cx: b.cx + d + 0.5, zEdge: b.z0 + 3,
        rx: 4.5, rz: 3.3, dir: 1, segments: 24, fasciaV: 0.47,
      }));
      level.lights[(b.z0 + 4) * level.w + b.cx + d] = LIGHT.ON;
    }
    const mid = b.cz + 2;
    // Dansegulvet midt i, scenen i sør med sceneteppet bak.
    for (let x = b.cx - 8; x <= b.cx + 8; x += 4) for (let z = mid - 6; z <= mid + 6; z += 4) safeAdd(level, { id: 'parquet', x, z, rot: 0 });
    addBlock(level, b.cx - 9, b.z1 - 5, b.cx + 9, b.z1, 4);
    for (let x = b.cx - 8; x <= b.cx + 8; x += 2) safeAdd(level, { id: 'stagecurtain', x, z: b.z1, rot: 2, scale: 1.25 });
    safeAdd(level, { id: 'sheetpiano', x: b.cx - 5, z: b.z1 - 3, rot: 3 });
    safeAdd(level, { id: 'micstand', x: b.cx, z: b.z1 - 4, rot: 2 });
    for (const dx of [2, 4, 6]) safeAdd(level, { id: 'foldingchair', x: b.cx + dx, z: b.z1 - 3, rot: 2 });
    for (const dx of [-6, 0, 6]) for (const dz of [3, 7]) level.lights[(b.z1 - dz) * level.w + b.cx + dx] = LIGHT.ON;
    // Bordene rundt, tre rader på hver side og en rad langs balkongen. Én stol er skjøvet ut.
    let n = 0;
    for (const s of [-1, 1]) for (const dx of [13, 17, 21, 25]) for (let z = mid - 9; z <= mid + 15; z += 4) {
      safeAdd(level, { id: 'balltable', x: b.cx + s * dx, z: z + (dx % 8 === 5 ? 1 : 0), rot: 0, v: n++ === 9 ? 1 : 0 });
    }
    for (const dx of [-8, -4, 4, 8]) safeAdd(level, { id: 'balltable', x: b.cx + dx, z: mid - 11, rot: 0, v: 0 });
    for (const [dx, dz] of [[-8, -6], [0, -6], [8, -6], [-8, 5], [0, 5], [8, 5], [-19, -4], [19, -4], [-19, 7], [19, 7]]) safeAdd(level, { id: 'chandelier', x: b.cx + dx, z: mid + dz, rot: 0 });
    trimHall(level, [b.x0, b.z0, b.x1, b.z1], { from: 6, step: 8, beams: false });
    return level;
  },

  // 94 (playroom:blank) – Minigolfen: en jevnt buet S-bro bukter seg over to sletter av kunstgress med ni hull. Mølla går fortsatt.
  94(rand, name, opts) {
    const { level, box: b } = buildOverlook({
      theme: 'playroom', variant: 'blank', w: 62, h: 38, floor: 5.0, height: 10.5, hallLamp: 5,
      shape: () => false,
      fog: 0.17, bright: 1.25, ...opts, name,
    });
    const zMid = b.cz + 1.5; // 19,5: med halfWidth 2,5 treffer kantene eksakt heltallsruter (z = 17..22)
    const sCurve = (t) => zMid + ((Math.sin(t * Math.PI * 2) * Math.sin(t * Math.PI)) / 0.7698) * 5.6;
    attachBridge(level, makeRibbonBridge({
      y: 5.0, halfWidth: 2.5, thickness: 0.44,
      xStart: b.x0 + 3, xEnd: b.x1 - 2, zAt: sCurve, segments: 64,
      pillars: [0.25, 0.5, 0.75],
    }));
    for (let k = 1; k < 8; k++) {
      const t = k / 8;
      const lx = Math.round(b.x0 + 3 + (b.x1 - b.x0 - 5) * t);
      const lz = Math.round(sCurve(t));
      level.lights[lz * level.w + lx] = LIGHT.ON;
    }
    paintBelow(level, b.x0, b.z0, b.x1, b.z1, FINISH.LAWN);
    const hole = (v, x, z, rot) => safeAdd(level, { id: v < 0 ? 'golfmill' : 'golflane', x, z, rot, ...(v < 0 ? {} : { v }) });
    for (const [v, u, z, rot] of [[0, 6, 6, 0], [3, 11, 6, 0], [1, 17, 4, 1], [-1, 24, 7, 0], [2, 30, 9, 0], [5, 36, 9, 2], [4, 40, 5, 0]]) hole(v, b.x0 + u, z, rot);
    for (const [v, u, z, rot] of [[5, 6, 30, 2], [4, 14, 33, 1], [-1, 22, 30, 2], [0, 28, 28, 2], [1, 34, 32, 1], [3, 40, 28, 2]]) hole(v, b.x0 + u, z, rot);
    for (const [id, u, z, rot] of [['trashcan', 14, 8, 0], ['mallbench', 20, 9, 2], ['mallbench', 9, 26, 0], ['rock', 33, 5, 0], ['rock', 18, 27, 1], ['pottedpalm', 27, 4, 0], ['pottedpalm', 37, 33, 0], ['pottedpalm', 4, 34, 0], ['trashcan', 31, 28, 0]]) safeAdd(level, { id, x: b.x0 + u, z, rot });
    trimHall(level, [b.x0, b.z0, b.x1, b.z1], { from: 6, step: 8, pilasters: false });
    return level;
  },
};
