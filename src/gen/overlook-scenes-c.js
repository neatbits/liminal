// 12 nye, nyskapende skreddersydde utsiktsnivåer (25, 38, 43, 53, 56, 75, 77, 84, 88, 92, 93, 98):
// fjerner de siste lavtak-kjellerne og duplikat-lekerommene med helt nye former (svevende øy,
// tvillingbro over doble sjakter, innendørs skolegård, Playroom-hav med Wildness-bølger,
// tretopp-jungelbro, steril karantenesilo og dypt maskinavgrunn). Ren logikk (ingen three.js).
import { TILE, LIGHT } from '../core/level.js';
import { FINISH } from '../core/finishes.js';
import { buildOverlook, safeAdd, fillWater, addBlock, paintBelow, rimLeds, addLockRoom, facing } from './overlook-kit.js';

export const OVERLOOK_C = {
  // 25 (airport:classic) – Midnatts-gaten (brev 25): bred promenade over en enorm, stille avgangshall med benkerader og en ensom vakt ved gaten.
  25(rand, name, opts) {
    const { level, box: b } = buildOverlook({ theme: 'airport', variant: 'classic', shape: 'north', w: 68, h: 42, floor: 4.5, height: 10.5, fog: 0.24, bright: 1.15, ...opts, name });
    paintBelow(level, b.bx0, b.bz0, b.bx1, b.bz1, FINISH.TILES);
    for (let x = b.bx0 + 5; x <= b.bx1 - 5; x += 6) {
      safeAdd(level, { id: 'mallbench', x, z: b.bz0 + 6, rot: 0 });
      safeAdd(level, { id: 'mallbench', x, z: b.bz0 + 11, rot: 0 });
      safeAdd(level, { id: 'mallbench', x, z: b.bz0 + 16, rot: 0 });
    }
    safeAdd(level, { id: 'receptiondesk', x: b.cx, z: b.bz1 - 4, rot: 2 });
    safeAdd(level, { id: 'luggagecart', x: b.cx - 8, z: b.bz1 - 6, rot: 1 });
    safeAdd(level, { id: 'luggagecart', x: b.cx + 8, z: b.bz1 - 6, rot: 3 });
    safeAdd(level, { id: 'cashier', x: b.cx, z: b.bz1 - 2, rot: 2, still: true });
    return level;
  },

  // 38 (playroom:ocean) – Leke-havet: svevende sentral øy-plattform over et vilt innendørs hav (Wildness!) med skum-atoller og seilende båt.
  38(rand, name, opts) {
    const { level, box: b } = buildOverlook({
      theme: 'playroom', variant: 'ocean', shape: 'island', w: 70, h: 44, floor: 4.8, height: 12.0,
      fog: 0.22, bright: 1.25, hang: 4.0, waves: 4, wildWaves: true, poolGlow: '#2eb8d8', hallLamp: 6, ...opts, name,
    });
    fillWater(level, b.bx0 - 1, b.z0 + 1, b.bx1 + 1, b.z1 - 1, 22);
    // Fargerike skum-atoller stikkende opp av bølgene i hjørnene.
    addBlock(level, b.bx0 + 3, b.z0 + 3, b.bx0 + 8, b.z0 + 8, 6);
    addBlock(level, b.bx1 - 8, b.z1 - 8, b.bx1 - 3, b.z1 - 3, 6);
    safeAdd(level, { id: 'softpillar', x: b.bx0 + 5, z: b.z0 + 5, rot: 0 });
    safeAdd(level, { id: 'softblock', x: b.bx1 - 5, z: b.z1 - 5, rot: 0 });
    // Seilende båt i sørkanalen + sirkulerende baderinger og ender i nord.
    safeAdd(level, {
      id: 'boat', x: b.cx, z: b.z1 - 6, rot: 1, scale: 0.62,
      vista: { kind: 'sail', x0: b.bx0 + 4, z0: b.z1 - 6, x1: b.bx1 - 4, z1: b.z1 - 6, speed: 2.0, pause: 5.0, phase: 1.0 },
    });
    for (let k = 0; k < 4; k++) {
      safeAdd(level, { id: k % 2 ? 'ringpink' : 'ringyellow', x: b.cx - 4 + k * 2, z: b.z0 + 7, rot: 0, vista: { kind: 'circle', cx: b.cx, cz: b.z0 + 7, r: 4.5, speed: 0.3, phase: k * 1.57, water: true } });
    }
    return level;
  },

  // 43 (school:grey) – Den innendørs skolegården (LOCK): mezzanin med låst rektorkontor oppe, over en gresskledd skolegård med pulter ute i gresset.
  43(rand, name, opts) {
    const { level, box: b } = buildOverlook({ theme: 'school', variant: 'grey', shape: 'ring', w: 66, h: 42, floor: 4.5, height: 10.5, fog: 0.22, bright: 1.2, ...opts, name });
    addLockRoom(level, b.cx - 10, b.z0 + 3, 'north', 45);
    paintBelow(level, b.bx0, b.bz0, b.bx1, b.bz1, FINISH.LAWN);
    for (let x = b.bx0 + 5; x <= b.bx1 - 5; x += 6) {
      for (let z = b.cz - 2; z <= b.bz1 - 4; z += 5) {
        safeAdd(level, { id: 'desk', x, z, rot: 2 });
        safeAdd(level, { id: 'woodenchair', x, z: z + 1, rot: 2 });
      }
    }
    safeAdd(level, { id: 'streetlamp', x: b.bx0 + 5, z: b.cz - 6, rot: 0 });
    safeAdd(level, { id: 'streetlamp', x: b.bx1 - 5, z: b.cz - 6, rot: 0 });
    safeAdd(level, { id: 'pottedtree', x: b.cx + 8, z: b.cz - 6, rot: 0 });
    safeAdd(level, { id: 'gardenbench', x: b.cx + 4, z: b.cz - 6, rot: 0 });
    return level;
  },

  // 53 (ward:sterile) – Karantenesiloen (LOCK): tvillingbro over to dype sjakter — én isolasjonsseng i vest, ett glødende rensebasseng + Den Høye i øst.
  53(rand, name, opts) {
    const { level, box: b } = buildOverlook({ theme: 'ward', variant: 'sterile', shape: 'twinbridge', w: 68, h: 42, floor: 5.0, height: 11.0, fog: 0.22, bright: 1.2, ...opts, name });
    addLockRoom(level, b.bx0 + 3, b.z0 + 3, 'north', 50);
    // Vest-sjakt: steril isolasjonsseng omringet av traller under ett skarpt lys.
    paintBelow(level, b.bx0, b.bz0, b.cx - 2, b.bz1, FINISH.TILES);
    const wx = Math.floor((b.bx0 + b.cx - 2) / 2);
    safeAdd(level, { id: 'hospitalbed', x: wx, z: b.cz + 3, rot: 0 });
    safeAdd(level, { id: 'surgicallamp', x: wx, z: b.cz + 3, rot: 0 });
    level.lights[(b.cz + 3) * level.w + wx] = LIGHT.ON;
    for (const [dx, dz] of [[-4, 0], [4, 0], [0, -4], [0, 4]]) {
      safeAdd(level, { id: 'medicaltrolley', x: wx + dx, z: b.cz + 3 + dz, rot: facing(-dx, -dz) });
    }
    // Øst-sjakt: dypt, turkisglødende rensebasseng med en tørr betongøy og Den Høye.
    fillWater(level, b.cx + 2, b.bz0, b.bx1, b.bz1, 20);
    level.poolGlow = '#44d0c8';
    level.waves = 2;
    const ex = Math.floor((b.cx + 2 + b.bx1) / 2);
    addBlock(level, ex - 2, b.cz - 2, ex + 2, b.cz + 2, 4);
    safeAdd(level, { id: 'tallone', x: ex, z: b.cz, rot: 3, vanish: true });
    return level;
  },

  // 56 (school:exam) – Den mørke gymsalen: høyt tribunegalleri med følgelys over en blank parkettsal der én stol og Den Høye står midt på banen.
  56(rand, name, opts) {
    const { level, box: b } = buildOverlook({ theme: 'school', variant: 'exam', shape: 'north', w: 66, h: 42, floor: 5.0, height: 11.5, fog: 0.25, bright: 1.0, hallLamp: 9, ...opts, name });
    paintBelow(level, b.bx0, b.bz0, b.bx1, b.bz1, FINISH.COURT);
    level.lights[(b.cz + 3) * level.w + b.cx] = LIGHT.ON;
    safeAdd(level, { id: 'woodenchair', x: b.cx - 2, z: b.cz + 3, rot: 1 });
    safeAdd(level, { id: 'tallone', x: b.cx + 2, z: b.cz + 3, rot: 3, vanish: true });
    for (let x = b.bx0 + 6; x <= b.bx1 - 6; x += 10) {
      safeAdd(level, { id: 'indoorbench', x, z: b.bz1 - 3, rot: 2 });
    }
    return level;
  },

  // 75 (basement:cold) – Betongsiloen (LOCK): svevende betongøy 5,5 m over en iskald bunkersjakt med høye betongtårn og en vandrende skikkelse i bunnen.
  75(rand, name, opts) {
    const { level, box: b } = buildOverlook({ theme: 'basement', variant: 'cold', shape: 'island', w: 68, h: 44, floor: 5.5, height: 12.5, fog: 0.3, bright: 1.05, hallLamp: 8, ...opts, name });
    addLockRoom(level, b.cx - 2, b.cz - 10, 'south', 55);
    addBlock(level, b.bx0 + 3, b.z0 + 3, b.bx0 + 8, b.z0 + 9, 32);
    addBlock(level, b.bx1 - 8, b.z0 + 3, b.bx1 - 3, b.z0 + 9, 28);
    addBlock(level, b.bx0 + 4, b.z1 - 9, b.bx0 + 9, b.z1 - 3, 36);
    addBlock(level, b.bx1 - 9, b.z1 - 9, b.bx1 - 4, b.z1 - 3, 30);
    safeAdd(level, { id: 'lotlamp', x: b.bx0 + 11, z: b.z1 - 6, rot: 0 });
    safeAdd(level, { id: 'lotlamp', x: b.bx1 - 11, z: b.z1 - 6, rot: 0 });
    safeAdd(level, { id: 'tallone', x: b.bx0 + 11, z: b.z1 - 5, rot: 1, vista: { kind: 'patrol', x0: b.bx0 + 11, z0: b.z1 - 5, x1: b.bx1 - 11, z1: b.z1 - 5, speed: 0.7, pause: 3.0 } });
    return level;
  },

  // 77 (playroom:bounce) – Trampoline-kolosseumet: svevende neon-øy over en dyp UV-arena med 10 trampoliner og to ringer av sirkulerende baller.
  77(rand, name, opts) {
    const { level, box: b } = buildOverlook({ theme: 'playroom', variant: 'bounce', shape: 'island', w: 68, h: 44, floor: 4.8, height: 11.0, fog: 0.24, bright: 1.15, hallLamp: 7, ...opts, name });
    rimLeds(level, b.x0, b.z0, b.x1, b.z1, 1);
    for (let x = b.bx0 + 5; x <= b.bx1 - 5; x += 9) {
      safeAdd(level, { id: 'trampoline', x, z: b.z0 + 6, rot: 0 });
      safeAdd(level, { id: 'trampoline', x, z: b.z1 - 6, rot: 0 });
    }
    for (let k = 0; k < 6; k++) {
      safeAdd(level, { id: 'playball', x: b.cx - 10 + k * 2, z: b.z0 + 11, rot: 0, vista: { kind: 'circle', cx: b.cx - 8, cz: b.z0 + 11, r: 3.6, speed: 0.42, phase: k * 1.05 } });
      safeAdd(level, { id: 'playball', x: b.cx + 4 + k * 2, z: b.z1 - 11, rot: 0, vista: { kind: 'circle', cx: b.cx + 8, cz: b.z1 - 11, r: 3.6, speed: -0.38, phase: k * 1.05 } });
    }
    return level;
  },

  // 84 (playroom:jungle) – Tretopp-broen: slynget S-viadukt over en gjengrodd innendørs jungel med palmer, trær, steinfontene og hagelykter.
  84(rand, name, opts) {
    const { level, box: b } = buildOverlook({ theme: 'playroom', variant: 'jungle', shape: 'zigzag', w: 68, h: 44, floor: 5.0, height: 11.5, fog: 0.26, bright: 1.2, ...opts, name });
    paintBelow(level, b.bx0, b.z0 + 1, b.bx1, b.z1 - 1, FINISH.LAWN);
    safeAdd(level, { id: 'fountain', x: b.bx0 + 10, z: b.cz + 8, rot: 0 });
    safeAdd(level, { id: 'conservatoryarch', x: b.cx + 10, z: b.z0 + 8, rot: 0 });
    for (const [x, z] of [[b.bx0 + 5, b.cz + 4], [b.bx0 + 14, b.cz + 11], [b.bx0 + 6, b.cz + 13], [b.cx + 6, b.z0 + 5], [b.cx + 15, b.z0 + 10], [b.cx + 12, b.z0 + 4], [b.bx1 - 6, b.cz - 4]]) {
      safeAdd(level, { id: (x + z) % 2 ? 'pottedpalm' : 'pottedtree', x, z, rot: 0 });
    }
    safeAdd(level, { id: 'gardenlamp', x: b.bx0 + 10, z: b.cz + 4, rot: 0 });
    safeAdd(level, { id: 'gardenlamp', x: b.cx + 10, z: b.z0 + 12, rot: 0 });
    return level;
  },

  // 88 (basement:low) – Damp- og kjelsjakten (LOCK): erstatter lavtak-vaskekjeller med 11,5 m høy tvillingbro over dampende vann og glødende oransje lys.
  88(rand, name, opts) {
    const { level, box: b } = buildOverlook({
      theme: 'basement', variant: 'low', shape: 'twinbridge', w: 68, h: 42, floor: 5.0, height: 11.5,
      fog: 0.28, bright: 1.1, waves: 2, poolGlow: '#d07428', hallLamp: 7, ...opts, name,
    });
    addLockRoom(level, b.bx1 - 9, b.z0 + 3, 'north', 50);
    rimLeds(level, b.x0, b.z0, b.x1, b.z1, 3);
    fillWater(level, b.bx0, b.bz0, b.cx - 2, b.bz1, 16);
    fillWater(level, b.cx + 2, b.bz0, b.bx1, b.bz1, 16);
    addBlock(level, b.bx0 + 5, b.cz - 3, b.bx0 + 11, b.cz + 3, 6);
    addBlock(level, b.cx + 6, b.cz - 3, b.cx + 12, b.cz + 3, 6);
    safeAdd(level, { id: 'counter', x: b.bx0 + 8, z: b.cz, rot: 0 });
    safeAdd(level, { id: 'cardboxbig', x: b.cx + 9, z: b.cz, rot: 0 });
    return level;
  },

  // 92 (school:summer) – Sommerkantine-atriumet: bredt amfigalleri over en solbelyst, tom kantinehall med langbord og iskremkiosk.
  92(rand, name, opts) {
    const { level, box: b } = buildOverlook({ theme: 'school', variant: 'summer', shape: 'archway', w: 68, h: 42, floor: 4.5, height: 10.5, fog: 0.18, bright: 1.3, ...opts, name });
    paintBelow(level, b.bx0, b.bz0, b.bx1, b.bz1, FINISH.CAFE);
    for (let x = b.bx0 + 5; x <= b.bx1 - 5; x += 6) {
      for (const z of [b.cz - 4, b.cz + 4]) {
        safeAdd(level, { id: 'cafeteriatable', x, z, rot: 0 });
        safeAdd(level, { id: 'plasticchair', x, z: z - 2, rot: 0 });
        safeAdd(level, { id: 'plasticchair', x, z: z + 2, rot: 2 });
      }
    }
    safeAdd(level, { id: 'icecream', x: b.bx1 - 5, z: b.cz, rot: 3 });
    return level;
  },

  // 93 (library) – Det lukkede bokhvelvet: tvillingbro over to dype bokmagasiner med høye hyller, grønne lamper og en patruljerende Høye.
  93(rand, name, opts) {
    const { level, box: b } = buildOverlook({ theme: 'library', shape: 'twinbridge', w: 68, h: 42, floor: 5.0, height: 11.0, fog: 0.26, bright: 1.05, hallLamp: 7, ...opts, name });
    for (const [xStart, xEnd] of [[b.bx0 + 3, b.cx - 4], [b.cx + 4, b.bx1 - 3]]) {
      for (let x = xStart; x <= xEnd; x += 5) {
        safeAdd(level, { id: 'librarybookcase', x, z: b.bz0 + 3, rot: 0 });
        safeAdd(level, { id: 'librarybookcase', x, z: b.bz1 - 3, rot: 2 });
      }
      const mx = Math.floor((xStart + xEnd) / 2);
      safeAdd(level, { id: 'librarytable', x: mx, z: b.cz, rot: 0 });
      safeAdd(level, { id: 'bankerslamp', x: mx, z: b.cz, rot: 0 });
    }
    safeAdd(level, { id: 'tallone', x: b.cx + 5, z: b.cz + 5, rot: 1, vista: { kind: 'patrol', x0: b.cx + 4, z0: b.cz + 5, x1: b.bx1 - 4, z1: b.cz + 5, speed: 0.7, pause: 3.0 } });
    return level;
  },

  // 98 (basement:service) – Den dype maskinavgrunnen (LOCK): nest siste nivå — svevende betongøy over mørkt stormvann, betongmonolitter og røde LED-striper.
  98(rand, name, opts) {
    const { level, box: b } = buildOverlook({
      theme: 'basement', variant: 'service', shape: 'island', w: 70, h: 44, floor: 5.5, height: 12.5,
      fog: 0.28, bright: 1.05, waves: 3, wildWaves: true, poolGlow: '#3a5870', hallLamp: 8, ...opts, name,
    });
    addLockRoom(level, b.cx - 2, b.cz - 10, 'south', 55);
    rimLeds(level, b.x0, b.z0, b.x1, b.z1, 8);
    fillWater(level, b.bx0 - 1, b.z0 + 1, b.bx1 + 1, b.z1 - 1, 24);
    addBlock(level, b.bx0 + 4, b.z1 - 10, b.bx0 + 9, b.z1 - 4, 34);
    addBlock(level, b.cx - 3, b.z1 - 9, b.cx + 3, b.z1 - 3, 38);
    addBlock(level, b.bx1 - 9, b.z1 - 10, b.bx1 - 4, b.z1 - 4, 32);
    safeAdd(level, { id: 'tallone', x: b.cx, z: b.z1 - 6, rot: 2, vanish: true }); // står på betongmonolitten i mørket!
    return level;
  },
};
