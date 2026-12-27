// Tre av utsiktsnivåene i første halvdel av Noclip (21, 32, 47):
// (13, 15, 17, 23, 31, 37 er erstattet av skreddersydde bakkenivå-rom i gen/craft-levels-a.js;
// 22, 33, 34, 38 og 44 er i betongbyen i gen/city-levels.js). Ren logikk (ingen three.js).
import { FINISH } from '../core/finishes.js';
import { buildOverlook, safeAdd, fillWater, addBlock, paintBelow } from './overlook-kit.js';
import { trimHall } from './hall-trim.js';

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

  // 47 (pool:cathedral) – Stupetårnet i stormen (brev 47): gangen er en femmeter ut over et basseng som går i sjø (Wildness). Rett over
  // står det ekte tårnet, tribunene er tomme, og en fiskebåt som ikke skal være her, stamper i bølgene.
  47(rand, name, opts) {
    const { level, box: b } = buildOverlook({
      theme: 'pool', variant: 'cathedral', w: 72, h: 44, floor: 4.8, height: 12.0,
      shape: (x, z, { z0, cx }) => z < z0 + 4 || (Math.abs(x - cx) <= 1 && z < z0 + 13),
      fog: 0.2, bright: 1.25, hang: 4.0, waves: 4, wildWaves: true, poolGlow: '#3ec4d6', hallLamp: 6, ...opts, name,
    });
    const deck = b.z1 - 8;
    fillWater(level, b.x0, b.z0, b.x1, deck - 1, 24);
    addBlock(level, b.x0, deck, b.x1, b.z1, 6); // dekket i sør ligger over bølgene
    paintBelow(level, b.x0, deck, b.x1, b.z1, FINISH.TILES);
    for (let x = b.bx0; x <= b.bx1; x++) level.openEdges = [...(level.openEdges ?? []), `${x},${deck},0,-1`];
    safeAdd(level, { id: 'divetower', x: b.cx, z: deck + 2, rot: 2 });
    for (const dx of [-20, -16, -12, 12, 16, 20]) safeAdd(level, { id: 'bleacher', x: b.cx + dx, z: b.z1, rot: 2 });
    for (let dx = 6; dx <= 21; dx += 3) for (const s of [-1, 1]) safeAdd(level, { id: 'startblock', x: b.cx + s * dx, z: deck, rot: 2 });
    for (const dx of [-7, 7]) safeAdd(level, { id: 'lifeguard', x: b.cx + dx, z: deck + 3, rot: 2 });
    for (const dx of [-4, 4]) safeAdd(level, { id: 'poolladder', x: b.cx + dx, z: deck + 5, rot: 0, tip: 1 }); // stigene ligger på dekket: ingen kommer opp
    safeAdd(level, {
      id: 'boat', x: b.cx - 15, z: b.cz - 1, rot: 1, scale: 0.72,
      vista: { kind: 'bob', baseY: -0.62, phase: 0.8 },
    });
    safeAdd(level, { id: 'ringpink', x: b.cx + 10, z: b.cz + 1, rot: 0, vista: { kind: 'bob', phase: 0.4 } });
    safeAdd(level, { id: 'ringyellow', x: b.cx + 17, z: b.cz + 6, rot: 0, vista: { kind: 'bob', phase: 2.1 } });
    safeAdd(level, { id: 'ringorange', x: b.cx + 4, z: b.cz - 3, rot: 0, vista: { kind: 'bob', phase: 3.2 } });
    trimHall(level, [b.x0, b.z0, b.x1, b.z1], { from: 6, step: 8 });
    return level;
  },
};
