// De neste 15 skreddersydde utsiktsnivåene (51–95): engroslager, avgrunnsbasseng med glød og virvel,
// kjempe-lekerom, indre hotellgård, neon-arkadegrop, pustende ventil, operasjonssal, Babbdi-kløft,
// gammel skolesal, midnatts-styrerom m.m. Ren logikk (ingen three.js).
import { TILE, LIGHT } from '../core/level.js';
import { FINISH } from '../core/finishes.js';
import { buildOverlook, safeAdd, fillWater, addBlock, paintBelow, rimLeds, facing } from './overlook-kit.js';

export const OVERLOOK_B = {
  // 51 (supermarket:wholesale) – Nattlageret under: høy lagerbro over rader av gondoler, frysere og en ensom vakt ved kassen.
  51(rand, name, opts) {
    const { level, box: b } = buildOverlook({ theme: 'supermarket', variant: 'wholesale', shape: 'bridge', w: 66, h: 42, floor: 4.5, height: 10.0, fog: 0.25, ...opts, name });
    for (let x = b.bx0 + 4; x <= b.bx1 - 4; x += 6) {
      safeAdd(level, { id: 'gondola', x, z: b.z0 + 6, rot: 0 });
      safeAdd(level, { id: 'freezer', x, z: b.z1 - 6, rot: 2 });
    }
    safeAdd(level, { id: 'counter', x: b.cx, z: b.z0 + 12, rot: 0 });
    safeAdd(level, { id: 'tallone', x: b.cx + 12, z: b.z1 - 11, rot: 2, vanish: true });
    return level;
  },

  // 52 (pool:deep) – Avgrunnsbassenget (brev 52): mørkt midnattsbasseng med turkis undervannsglød, søyler og sakte virvel av ringer/ender.
  52(rand, name, opts) {
    const { level, box: b } = buildOverlook({
      theme: 'pool', variant: 'deep', shape: 'ring', w: 66, h: 42, floor: 5.0, height: 11.5,
      fog: 0.28, bright: 1.0, hang: 3.6, waves: 3, poolGlow: '#1ca8c8', hallLamp: 8, ...opts, name,
    });
    fillWater(level, b.bx0 - 1, b.bz0 - 1, b.bx1 + 1, b.bz1 + 1, 28);
    for (const [dx, dz] of [[-12, -7], [12, -7], [-12, 7], [12, 7]]) {
      level.tiles[(b.cz + dz) * level.w + (b.cx + dx)] = TILE.PILLAR;
    }
    for (let k = 0; k < 5; k++) {
      safeAdd(level, { id: k % 2 ? 'ringpink' : 'ringyellow', x: b.cx + k * 2 - 4, z: b.cz, rot: 0, vista: { kind: 'circle', cx: b.cx, cz: b.cz, r: 5.5, speed: 0.22, phase: k * 1.25, water: true } });
    }
    safeAdd(level, { id: 'dryduck', x: b.cx, z: b.cz + 2, rot: 0, vista: { kind: 'circle', cx: b.cx, cz: b.cz, r: 2.2, speed: -0.35, phase: 0.5, water: true } });
    return level;
  },

  // 55 (playroom:pickup) – Kjempens lekegrind: balkong over et nedsenket lekerom der 16 stoler står i sirkel rundt én enslig TV.
  55(rand, name, opts) {
    const { level, box: b } = buildOverlook({ theme: 'playroom', variant: 'pickup', shape: 'south', w: 66, h: 40, floor: 4.5, height: 10.0, fog: 0.24, ...opts, name });
    safeAdd(level, { id: 'tv', x: b.cx, z: b.bz0 + 10, rot: 0 });
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      const x = Math.round(b.cx + Math.cos(a) * 6.5);
      const z = Math.round(b.bz0 + 10 + Math.sin(a) * 5.5);
      safeAdd(level, { id: 'plasticchair', x, z, rot: facing(b.cx - x, b.bz0 + 10 - z) });
    }
    safeAdd(level, { id: 'trampoline', x: b.bx0 + 6, z: b.bz0 + 5, rot: 0 });
    safeAdd(level, { id: 'trampoline', x: b.bx1 - 6, z: b.bz0 + 5, rot: 0 });
    safeAdd(level, { id: 'softblock', x: b.bx0 + 6, z: b.bz0 + 15, rot: 0 });
    safeAdd(level, { id: 'softblock', x: b.bx1 - 6, z: b.bz0 + 15, rot: 0 });
    return level;
  },

  // 57 (hotel:empty) – Den hule indre gården: fire-sidig hotellmezzanin over en opplyst gårdsplass med bue, hagelykter og én enslig seng.
  57(rand, name, opts) {
    const { level, box: b } = buildOverlook({ theme: 'hotel', variant: 'empty', shape: 'ring', w: 64, h: 42, floor: 5.0, height: 11.0, fog: 0.22, bright: 1.2, ...opts, name });
    paintBelow(level, b.bx0 + 2, b.bz0 + 2, b.bx1 - 2, b.bz1 - 2, FINISH.LAWN);
    safeAdd(level, { id: 'double_bed', x: b.cx, z: b.cz, rot: 0 });
    safeAdd(level, { id: 'conservatoryarch', x: b.cx, z: b.cz - 6, rot: 0 });
    for (const [dx, dz] of [[-8, -6], [8, -6], [-8, 6], [8, 6]]) {
      safeAdd(level, { id: 'gardenlamp', x: b.cx + dx, z: b.cz + dz, rot: 0 });
      safeAdd(level, { id: 'gardenbench', x: b.cx + dx, z: b.cz + dz + (dz < 0 ? 3 : -3), rot: dz < 0 ? 0 : 2 });
    }
    return level;
  },

  // 60 (arcade:retro) – Neongropen: høy mørk balkong over en glødende arkadehall med rader av spillemaskiner, klomaskiner og popkorn.
  60(rand, name, opts) {
    const { level, box: b } = buildOverlook({ theme: 'arcade', variant: 'retro', shape: 'dual', w: 66, h: 42, floor: 4.5, height: 9.5, fog: 0.24, bright: 1.1, hallLamp: 7, ...opts, name });
    paintBelow(level, b.bx0, b.bz0, b.bx1, b.bz1, FINISH.ARCADE);
    rimLeds(level, b.x0, b.z0, b.x1, b.z1, 2);
    for (let x = b.bx0 + 4; x <= b.bx1 - 4; x += 4) {
      safeAdd(level, { id: 'arcade2', x, z: b.cz - 5, rot: 0 });
      safeAdd(level, { id: 'arcade2', x, z: b.cz + 5, rot: 2 });
    }
    safeAdd(level, { id: 'clawmachine', x: b.cx - 5, z: b.cz, rot: 1 });
    safeAdd(level, { id: 'clawmachine', x: b.cx + 5, z: b.cz, rot: 3 });
    safeAdd(level, { id: 'popcorn', x: b.cx, z: b.cz, rot: 0 });
    return level;
  },

  // 65 (playroom:neon) – Den pustende ventilen (brev 65): mørk hall rundt et sterilt flis-senter med glødende sjakt og sirkulerende baller.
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
      safeAdd(level, { id: 'playball', x: b.cx + k - 2, z: b.cz, rot: 0, vista: { kind: 'circle', cx: b.cx, cz: b.cz, r: 2.0, speed: 0.45, phase: k * 1.57, water: true } });
    }
    return level;
  },

  // 66 (ward:old) – Operasjonsamfiet: klassisk observasjonsgalleri over et nedsenket sykehusrom med operasjonsbord, traller og Den Høye.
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
    safeAdd(level, { id: 'tallone', x: b.cx + 3, z: b.cz + 3, rot: 3, vanish: true });
    return level;
  },

  // 70 (hotel:night) – Tusentrinn-galleriet (brev 70): lang natthotell-promenade over en dyp lobby-kløft med glødende gulvlamper og vandrer.
  70(rand, name, opts) {
    const { level, box: b } = buildOverlook({ theme: 'hotel', variant: 'night', shape: 'north', w: 70, h: 40, floor: 5.0, height: 11.0, fog: 0.28, bright: 1.05, hallLamp: 8, ...opts, name });
    for (let x = b.bx0 + 5; x <= b.bx1 - 5; x += 8) {
      level.tiles[(b.cz + 2) * level.w + x] = TILE.PILLAR;
      safeAdd(level, { id: 'homelamp', x: x + 2, z: b.cz + 5, rot: 0 });
      safeAdd(level, { id: 'classicarmchair', x: x + 2, z: b.cz + 8, rot: 2 });
    }
    safeAdd(level, { id: 'tallone', x: b.bx0 + 6, z: b.bz1 - 4, rot: 1, vista: { kind: 'patrol', x0: b.bx0 + 6, z0: b.bz1 - 4, x1: b.bx1 - 6, z1: b.bz1 - 4, speed: 0.72, pause: 3.2 } });
    return level;
  },

  // 73 (arcade:afterhours) – Premiehvelvet: etter stengetid vender alle spillemaskinene innover mot et ensomt gummiand-alter midt på gulvet.
  73(rand, name, opts) {
    const { level, box: b } = buildOverlook({ theme: 'arcade', variant: 'afterhours', shape: 'ring', w: 64, h: 40, floor: 4.5, height: 9.5, fog: 0.26, bright: 1.05, hallLamp: 7, ...opts, name });
    rimLeds(level, b.x0, b.z0, b.x1, b.z1, 5);
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2;
      const x = Math.round(b.cx + Math.cos(a) * 8);
      const z = Math.round(b.cz + Math.sin(a) * 6);
      safeAdd(level, { id: k % 3 === 0 ? 'clawmachine' : 'arcade2', x, z, rot: facing(b.cx - x, b.cz - z) });
    }
    safeAdd(level, { id: 'displaytable', x: b.cx, z: b.cz, rot: 0 });
    safeAdd(level, { id: 'dryduck', x: b.cx, z: b.cz, rot: 0, scale: 1.4 });
    return level;
  },

  // 79 (garage:sublevel) – Mellomrommet mellom rom (brev 79, Babbdi-kløft): høy betongbro over dyp bykløft med tårn, gatelykter og én lysende pult.
  79(rand, name, opts) {
    const { level, box: b } = buildOverlook({ theme: 'garage', variant: 'sublevel', shape: 'bridge', w: 70, h: 44, floor: 5.5, height: 12.0, fog: 0.24, bright: 1.15, hallLamp: 8, ...opts, name });
    // Høye betongtårn på begge sider av gangbroen, med dype gater mellom.
    addBlock(level, b.bx0 + 3, b.z0 + 3, b.bx0 + 9, b.z0 + 10, 34);
    addBlock(level, b.cx - 4, b.z0 + 2, b.cx + 3, b.z0 + 9, 40);
    addBlock(level, b.bx1 - 10, b.z0 + 4, b.bx1 - 4, b.z0 + 11, 30);
    addBlock(level, b.bx0 + 5, b.z1 - 11, b.bx0 + 11, b.z1 - 4, 36);
    addBlock(level, b.bx1 - 11, b.z1 - 10, b.bx1 - 5, b.z1 - 3, 38);
    safeAdd(level, { id: 'streetlamp', x: b.bx0 + 12, z: b.z0 + 8, rot: 0 });
    safeAdd(level, { id: 'streetlamp', x: b.cx + 6, z: b.z1 - 8, rot: 0 });
    safeAdd(level, { id: 'smallcar', x: b.bx0 + 14, z: b.z1 - 7, rot: 1 });
    safeAdd(level, { id: 'desk', x: b.cx, z: b.z1 - 7, rot: 2 });
    safeAdd(level, { id: 'desklamp', x: b.cx, z: b.z1 - 7, rot: 2 });
    safeAdd(level, { id: 'tallone', x: b.cx, z: b.z0 + 6, rot: 0, vanish: true }); // oppe på det midterste betongtårnet!
    return level;
  },

  // 80 (school:old) – Den nedsenkede eksamenssalen: gammel skolemezzanin over rader av skolepulter rettet mot én tavle og Den Høye ved kateteret.
  80(rand, name, opts) {
    const { level, box: b } = buildOverlook({ theme: 'school', variant: 'old', shape: 'ring', w: 66, h: 42, floor: 4.5, height: 10.0, fog: 0.22, bright: 1.2, ...opts, name });
    paintBelow(level, b.bx0, b.bz0, b.bx1, b.bz1, FINISH.COURT);
    for (let x = b.bx0 + 4; x <= b.bx1 - 10; x += 5) {
      for (let z = b.bz0 + 4; z <= b.bz1 - 4; z += 4) {
        safeAdd(level, { id: 'desk', x, z, rot: 1 });
        safeAdd(level, { id: 'woodenchair', x: x - 1, z, rot: 1 });
      }
    }
    safeAdd(level, { id: 'desk2', x: b.bx1 - 5, z: b.cz, rot: 3 });
    safeAdd(level, { id: 'tallone', x: b.bx1 - 3, z: b.cz, rot: 3, vanish: true });
    return level;
  },

  // 85 (office:retro) – Det endeløse kontorhavet: fire-sidig galleri over et enormt gjengrodd kontorhav av identiske pulter og palmer.
  85(rand, name, opts) {
    const { level, box: b } = buildOverlook({ theme: 'office', variant: 'retro', shape: 'dual', w: 68, h: 42, floor: 4.5, height: 10.0, fog: 0.24, ...opts, name });
    paintBelow(level, b.bx0, b.bz0, b.bx1, b.bz1, FINISH.LAWN);
    for (let x = b.bx0 + 4; x <= b.bx1 - 4; x += 6) {
      for (let z = b.bz0 + 4; z <= b.bz1 - 4; z += 5) {
        safeAdd(level, { id: 'moderndesk', x, z, rot: 0 });
        safeAdd(level, { id: 'retropcdesktop', x, z, rot: 0 });
        safeAdd(level, { id: 'officechair', x, z: z + 2, rot: 2 });
      }
    }
    safeAdd(level, { id: 'pottedpalm', x: b.bx0 + 2, z: b.cz, rot: 0 });
    safeAdd(level, { id: 'pottedpalm', x: b.bx1 - 2, z: b.cz, rot: 0 });
    return level;
  },

  // 91 (airport:dawn) – Morgenavgangen: bred gangbro i gyllent daggry over en enorm, tom avgangshall med benkerader og bagasjekarusell.
  91(rand, name, opts) {
    const { level, box: b } = buildOverlook({ theme: 'airport', variant: 'dawn', shape: 'bridge', w: 68, h: 42, floor: 4.8, height: 11.0, fog: 0.2, bright: 1.25, ...opts, name });
    safeAdd(level, { id: 'carousel', x: b.cx, z: b.z0 + 8, rot: 0 });
    for (let x = b.bx0 + 5; x <= b.bx1 - 5; x += 6) {
      safeAdd(level, { id: 'mallbench', x, z: b.z1 - 6, rot: 2 });
      safeAdd(level, { id: 'mallbench', x, z: b.z1 - 11, rot: 2 });
    }
    safeAdd(level, { id: 'luggagecart', x: b.cx - 8, z: b.z0 + 11, rot: 1 });
    safeAdd(level, { id: 'luggagecart', x: b.cx + 8, z: b.z0 + 11, rot: 3 });
    return level;
  },

  // 94 (playroom:blank) – Det hvite rommet under (brev 94): nesten tomt, kritthvitt lekerom der én stol og Den Høye står stille i midten.
  94(rand, name, opts) {
    const { level, box: b } = buildOverlook({ theme: 'playroom', variant: 'blank', shape: 'ring', w: 62, h: 38, floor: 5.0, height: 10.5, fog: 0.18, bright: 1.3, ...opts, name });
    paintBelow(level, b.bx0, b.bz0, b.bx1, b.bz1, FINISH.TILES);
    safeAdd(level, { id: 'woodenchair', x: b.cx - 3, z: b.cz, rot: 1 });
    safeAdd(level, { id: 'tallone', x: b.cx + 3, z: b.cz, rot: 3, vanish: true });
    return level;
  },

  // 95 (office:night) – Midnatts-styreromet: mørk kontorgang over et monumentalt langbord med 16 stoler, bordlamper og en vandrende skikkelse.
  95(rand, name, opts) {
    const { level, box: b } = buildOverlook({ theme: 'office', variant: 'night', shape: 'south', w: 66, h: 40, floor: 4.5, height: 10.0, fog: 0.24, bright: 1.05, hallLamp: 7, ...opts, name });
    for (let x = b.cx - 10; x <= b.cx + 10; x += 4) {
      safeAdd(level, { id: 'cafeteriatable', x, z: b.bz0 + 10, rot: 0 });
      safeAdd(level, { id: 'desklamp', x, z: b.bz0 + 10, rot: 0 });
      safeAdd(level, { id: 'officechair', x, z: b.bz0 + 8, rot: 0 });
      safeAdd(level, { id: 'officechair', x, z: b.bz0 + 12, rot: 2 });
    }
    safeAdd(level, { id: 'tallone', x: b.cx - 13, z: b.bz0 + 15, rot: 1, vista: { kind: 'patrol', x0: b.cx - 13, z0: b.bz0 + 15, x1: b.cx + 13, z1: b.bz0 + 15, speed: 0.78, pause: 2.6 } });
    return level;
  },
};
