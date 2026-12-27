// De neste 7 skreddersydde bakkenivå-rommene i Noclip (55, 57, 60, 73, 80, 84, 92):
// inkluderer erstatninger for de siste sikksakk-/skråbroene (73, 84), en ekte arkadehall på gulvnivå (60),
// en innendørs klostergård (57), eksamenssal (80) og en varm, solbelyst kantine med byvinduer (92). Ren logikk.
import { LIGHT } from '../core/level.js';
import { FINISH } from '../core/finishes.js';
import { craftLevel, carve, passage, pillars, cityWindows, put, face, basin } from './craft-kit.js';
import { trimHall } from './hall-trim.js';
import { arcadeFloor, prizeVault } from './arcade-halls.js';

export const CRAFT_B = {
  // 55 (playroom:pickup) – Det stille lekerommet (pustepause): intimt barnerom med stolring rundt én TV og to trampoliner.
  55(rand, name, opts) {
    const { level, cz, x0, x1 } = craftLevel({ theme: 'playroom', variant: 'pickup', w: 50, h: 28, height: 4.2, fog: 0.22, name, ...opts });
    carve(level, [x0, 3, x1, level.h - 4], { ceil: 42, lamp: 6 });
    const cx = level.w >> 1;
    put(level, { id: 'tv', x: cx, z: cz, rot: 0 });
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2;
      const x = Math.round(cx + Math.cos(a) * 5.5);
      const z = Math.round(cz + Math.sin(a) * 4.5);
      put(level, { id: 'foldingchair', x, z, rot: face(cx - x, cz - z) });
    }
    put(level, { id: 'trampoline', x: x0 + 6, z: 6, rot: 0 });
    put(level, { id: 'trampoline', x: x1 - 6, z: level.h - 7, rot: 0 });
    return level;
  },

  // 57 (hotel:empty) – Den lukkede klostergården: flislagt søylegang rundt et innendørs gressrom med buegang, hagelykter og én ensom seng.
  57(rand, name, opts) {
    const { level, cz, x0, x1 } = craftLevel({ theme: 'hotel', variant: 'empty', w: 62, h: 36, height: 7.5, fog: 0.22, bright: 1.9, name, ...opts });
    carve(level, [x0, 3, x1, level.h - 4], { ceil: 75, finish: FINISH.TILES, lamp: 7 });
    carve(level, [x0 + 6, 8, x1 - 6, level.h - 9], { ceil: 75, finish: FINISH.LAWN, lamp: 0 });
    const xs = [];
    for (let x = x0 + 6; x <= x1 - 6; x += 6) xs.push(x);
    pillars(level, xs, [8, level.h - 9]);
    const cx = level.w >> 1;
    put(level, { id: 'double_bed', x: cx, z: cz + 4, rot: 2 });
    for (const [dx, dz] of [[-9, -5], [9, -5], [-9, 5], [9, 5]]) {
      put(level, { id: 'gardenlamp', x: cx + dx, z: cz + dz, rot: 0 });
      put(level, { id: 'gardenbench', x: cx + dx, z: cz + dz + (dz < 0 ? 3 : -3), rot: dz < 0 ? 0 : 2 });
    }
    trimHall(level, [x0, 3, x1, level.h - 4], { from: 6, step: 6 }); // bjelkene går over søylene
    return level;
  },

  // 60 (arcade:retro) – Arkadegulvet: øyer av maskiner, airhockey og kulebaner under neonringer (gen/arcade-halls.js).
  60: arcadeFloor,

  // 73 (arcade:afterhours) – Premiehvelvet: ringen av maskiner rundt gummianda på alteret (gen/arcade-halls.js).
  73: prizeVault,

  // 80 (school:old) – Eksamenssalen: skolegang → stor gammel gymsal med parkettgulv, pulter i snorrette rader og én tent lærerpult.
  80(rand, name, opts) {
    const { level, cz, x0, x1 } = craftLevel({ theme: 'school', variant: 'old', w: 66, h: 34, height: 6.8, fog: 0.22, bright: 1.15, name, ...opts });
    carve(level, [x0, cz - 3, x0 + 9, cz + 3], { ceil: 38, lamp: 5 });
    carve(level, [x0 + 10, 3, x1 - 10, level.h - 4], { ceil: 68, finish: FINISH.COURT, lamp: 7 });
    carve(level, [x1 - 9, cz - 3, x1, cz + 3], { ceil: 38, lamp: 5 });
    for (let x = x0 + 14; x <= x1 - 18; x += 3) {
      for (const z of [cz - 11, cz - 9, cz - 7, cz - 5, cz + 5, cz + 7, cz + 9, cz + 11]) {
        put(level, { id: 'pupildesk', x, z, rot: 3 });
        put(level, { id: 'pupilchair', x: x - 1, z, rot: 3, off: [0.3, 0] });
      }
    }
    // Tavla, kartet og klokka foran; jakkene deres henger fortsatt på veggen bak og i gangen inn.
    const [front, back] = [x1 - 10, x0 + 10];
    for (const [id, z] of [['chalkboard', cz - 6], ['worldmap', cz - 9], ['schoolclock', cz - 4], ['chalkboard', cz + 6], ['classposter', cz + 9]]) put(level, { id, x: front, z, rot: 1 });
    for (const [k, z] of [cz - 10, cz - 7, cz + 7, cz + 10].entries()) put(level, { id: 'coatpegs', x: back, z, rot: 3, v: k % 3 });
    for (let x = x0 + 2; x <= x0 + 8; x += 3) {
      put(level, { id: 'paperrow', x, z: cz - 3, rot: 0, v: x % 3 });
      put(level, { id: 'coatpegs', x, z: cz + 3, rot: 2, v: x % 3 });
    }
    trimHall(level, [x0 + 10, 3, x1 - 10, level.h - 4], { from: 6, step: 7, ducts: [cz - 6, cz + 6] });
    put(level, { id: 'desk2', x: x1 - 14, z: cz - 4, rot: 3 });
    put(level, { id: 'desklamp', x: x1 - 14, z: cz - 4, rot: 3 });
    return level;
  },

  // 84 (playroom:jungle) – Det gjengrodde drivhuset (erstatter sikksakk-broen): høy innendørs jungel på bakkenivå med steinfontene, bue og palmer.
  84(rand, name, opts) {
    const { level, cz, x0, x1 } = craftLevel({ theme: 'playroom', variant: 'jungle', w: 64, h: 36, height: 8.5, fog: 0.24, bright: 1.2, name, ...opts });
    carve(level, [x0, 3, x1, level.h - 4], { ceil: 85, finish: FINISH.LAWN, lamp: 8 });
    carve(level, [x0, cz - 2, x1, cz + 2], { ceil: 85, finish: FINISH.TILES, lamp: 0 }); // flislagt hagesti tvers over
    const cx = level.w >> 1;
    basin(level, cx - 7, cz + 7, 1);
    put(level, { id: 'fountain', x: cx - 7, z: cz + 7, rot: 0 });
    for (const [x, z] of [
      [x0 + 7, cz - 8], [x0 + 14, cz + 9], [cx - 12, cz - 9], [cx, cz - 10],
      [cx + 12, cz + 9], [x1 - 14, cz - 9], [x1 - 7, cz + 8],
    ]) {
      put(level, { id: (x + z) % 2 ? 'pottedpalm' : 'pottedtree', x, z, rot: 0 });
    }
    put(level, { id: 'gardenlamp', x: cx - 7, z: cz - 5, rot: 0 });
    put(level, { id: 'gardenlamp', x: cx + 7, z: cz + 5, rot: 0 });
    return level;
  },

  // 92 (school:summer) – Sommerkantinen (varm pustepause): solbelyst kantinehall med store vinduer mot betongbyen, langbord og iskremkiosk.
  92(rand, name, opts) {
    const { level, cz, x0, x1 } = craftLevel({ theme: 'school', variant: 'summer', w: 58, h: 30, height: 5.4, fog: 0.18, bright: 1.28, name, ...opts });
    carve(level, [x0, 1, x1, level.h - 2], { ceil: 54, finish: FINISH.CAFE, lamp: 7 });
    cityWindows(level, 'N', x0 + 4, x1 - 4, 3);
    cityWindows(level, 'S', x0 + 4, x1 - 4, 3);
    for (let x = x0 + 8; x <= x1 - 10; x += 7) {
      for (const z of [cz - 7, cz + 7]) {
        put(level, { id: 'cafeteriatable', x, z, rot: 0 });
      }
    }
    put(level, { id: 'counter', x: x1 - 6, z: cz - 5, rot: 1 });
    trimHall(level, [x0, 1, x1, level.h - 2], { from: 5, step: 7, ducts: [cz - 4, cz + 4] });
    return level;
  },
};
