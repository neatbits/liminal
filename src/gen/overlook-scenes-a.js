// De første 15 skreddersydde utsiktsnivåene (13–47): hvert har sin egen arkitekturform,
// eget tema og en utilgjengelig scene nede i dypet (mange med bevegelse: seilende båt på ville bølger,
// patruljerende Høye, Babbdi-inspirert betongby, oversvømt parkeringsdekk, T-banespor, bibliotekssal …).
// Ren logikk (ingen three.js).
import { TILE, LIGHT } from '../core/level.js';
import { FINISH } from '../core/finishes.js';
import { TIP } from '../core/object-tip.js';
import { buildOverlook, safeAdd, fillWater, addBlock, paintBelow, rimLeds, facing } from './overlook-kit.js';

export const OVERLOOK_A = {
  // 13 (backrooms:damp) – Det nedsenkede oppmålingsrommet: et rutenett av klappstoler rundt en ensom pult, og Den Høye i kanten.
  13(rand, name, opts) {
    const { level, box: b } = buildOverlook({ theme: 'backrooms', variant: 'damp', shape: 'north', floor: 4.5, height: 9.5, fog: 0.3, ...opts, name });
    for (let x = b.bx0 + 4; x <= b.bx1 - 4; x += 5) {
      for (let z = b.bz0 + 3; z <= b.bz1 - 3; z += 4) {
        safeAdd(level, { id: 'foldingchair', x, z, rot: facing(b.cx - x, b.cz - z) });
      }
    }
    safeAdd(level, { id: 'desk', x: b.cx, z: b.cz, rot: 2 });
    safeAdd(level, { id: 'desklamp', x: b.cx, z: b.cz, rot: 2 });
    safeAdd(level, { id: 'tallone', x: b.cx + 7, z: b.bz1 - 2, rot: 2, vanish: true });
    return level;
  },

  // 15 (playroom:tunnels) – Leke-bassenget i UV-mørke: neongrop med skumtårn, sirkulerende baller og ensom gummiand-ring.
  15(rand, name, opts) {
    const { level, box: b } = buildOverlook({ theme: 'playroom', variant: 'tunnels', shape: 'bridge', floor: 4.5, height: 9.5, fog: 0.25, bright: 1.1, hallLamp: 6, ...opts, name });
    rimLeds(level, b.x0, b.z0, b.x1, b.z1, 5);
    for (const [ox, oz] of [[-12, -8], [12, -8], [-12, 8], [12, 8]]) {
      safeAdd(level, { id: 'softblock', x: b.cx + ox, z: b.cz + oz, rot: 0 });
      safeAdd(level, { id: 'softpillar', x: b.cx + ox + 2, z: b.cz + oz, rot: 0 });
    }
    for (let k = 0; k < 6; k++) {
      safeAdd(level, { id: 'playball', x: b.cx - 8 + k * 3, z: b.bz0 + 4, rot: 0, vista: { kind: 'circle', cx: b.cx - 4, cz: b.bz0 + 6, r: 4.2, speed: 0.35, phase: k * 1.05 } });
    }
    for (let k = 0; k < 4; k++) {
      safeAdd(level, { id: 'dryduck', x: b.cx + 4 + k * 2, z: b.bz1 - 5, rot: 0, vista: { kind: 'circle', cx: b.cx + 6, cz: b.bz1 - 6, r: 3.4, speed: -0.26, phase: k * 1.57 } });
    }
    return level;
  },

  // 17 (backrooms:vast) – Gårdsrommet med gjentatte øy-kontorer: identiske pult-øyer der nede og én figur som vandrer mellom dem.
  17(rand, name, opts) {
    const { level, box: b } = buildOverlook({ theme: 'backrooms', variant: 'vast', shape: 'ring', w: 68, h: 42, floor: 5.0, height: 10.5, fog: 0.22, ...opts, name });
    for (let x = b.bx0 + 4; x <= b.bx1 - 4; x += 9) {
      for (let z = b.bz0 + 4; z <= b.bz1 - 4; z += 9) {
        addBlock(level, x - 2, z - 2, x + 2, z + 2, 4);
        safeAdd(level, { id: 'desk', x, z, rot: 0 });
        safeAdd(level, { id: 'desklamp', x, z, rot: 0 });
        safeAdd(level, { id: 'woodenchair', x, z: z + 1, rot: 2 });
      }
    }
    safeAdd(level, { id: 'tallone', x: b.bx0 + 2, z: b.cz, rot: 1, vista: { kind: 'patrol', x0: b.bx0 + 2, z0: b.cz, x1: b.bx1 - 2, z1: b.cz, speed: 0.75, pause: 3.0 } });
    return level;
  },

  // 21 (library) – Den mørke lesesalen (brev 21): ringer av bokhyller, grønne arkivlamper og Den Høye urørlig i midten.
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
    safeAdd(level, { id: 'tallone', x: b.cx, z: b.cz - 5, rot: 0, vanish: true });
    return level;
  },

  // 22 (garage:sodium) – Det oversvømte natriumdekket (brev 22): høy betongbro over mørkt vann, nedsunkne biler og Den Høye på en tørr øy.
  22(rand, name, opts) {
    const { level, box: b } = buildOverlook({ theme: 'garage', variant: 'sodium', shape: 'bridge', w: 66, h: 42, floor: 4.5, height: 9.5, fog: 0.28, waves: 2, ...opts, name });
    fillWater(level, b.bx0 - 1, b.z0 + 1, b.bx1 + 1, b.z1 - 1, 14);
    addBlock(level, b.cx - 4, b.bz0 + 3, b.cx + 4, b.bz0 + 9, 3); // tørr betongøy i nord
    addBlock(level, b.bx0 + 3, b.bz1 - 9, b.bx0 + 11, b.bz1 - 2, 3); // tørr øy i sørvest
    addBlock(level, b.bx1 - 11, b.bz1 - 9, b.bx1 - 3, b.bz1 - 2, 3); // tørr øy i sørøst
    safeAdd(level, { id: 'smallcar', x: b.bx0 + 7, z: b.bz1 - 6, rot: 1 });
    safeAdd(level, { id: 'coveredcar', x: b.bx1 - 7, z: b.bz1 - 6, rot: 3 });
    safeAdd(level, { id: 'lotlamp', x: b.cx - 3, z: b.bz0 + 4, rot: 0 });
    safeAdd(level, { id: 'tallone', x: b.cx, z: b.bz0 + 6, rot: 0, vanish: true });
    return level;
  },

  // 23 (hotel:grand) – Det store hotellatriumet: balkong over steinfontene, resepsjonsdisk og ekspeditøren stående stille ved fontenen.
  23(rand, name, opts) {
    const { level, box: b } = buildOverlook({ theme: 'hotel', variant: 'grand', shape: 'dual', w: 64, h: 42, floor: 4.5, height: 10.5, fog: 0.22, bright: 1.25, ...opts, name });
    paintBelow(level, b.bx0 + 2, b.bz0 + 2, b.bx1 - 2, b.bz1 - 2, FINISH.TILES);
    safeAdd(level, { id: 'fountain', x: b.cx, z: b.cz + 2, rot: 0 });
    safeAdd(level, { id: 'receptiondesk', x: b.cx, z: b.bz1 - 4, rot: 2 });
    for (const [dx, dz] of [[-9, -3], [9, -3], [-9, 6], [9, 6]]) {
      safeAdd(level, { id: 'pottedpalm', x: b.cx + dx, z: b.cz + dz, rot: 0 });
      safeAdd(level, { id: 'classicarmchair', x: b.cx + dx + (dx < 0 ? 3 : -3), z: b.cz + dz, rot: facing(-dx, 0) });
    }
    safeAdd(level, { id: 'cashier', x: b.cx + 4, z: b.cz + 2, rot: 3, still: true });
    return level;
  },

  // 31 (mall:afterhours) – Det stengte nedre kjøpesenteret (brev 31): mørk iskremkiosk og en ensom stolring rundt teppe og ferskenboks.
  31(rand, name, opts) {
    const { level, box: b } = buildOverlook({ theme: 'mall', variant: 'afterhours', shape: 'north', w: 66, h: 40, floor: 4.5, height: 10.0, fog: 0.28, bright: 1.1, ...opts, name });
    paintBelow(level, b.bx0, b.bz0, b.bx1, b.bz1, FINISH.RETAIL);
    safeAdd(level, { id: 'icecream', x: b.bx0 + 8, z: b.bz1 - 6, rot: 2 });
    safeAdd(level, { id: 'kiosk', x: b.bx1 - 8, z: b.bz1 - 6, rot: 2 });
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const x = Math.round(b.cx + Math.cos(a) * 4);
      const z = Math.round(b.cz + 3 + Math.sin(a) * 4);
      safeAdd(level, { id: 'woodenchair', x, z, rot: facing(b.cx - x, b.cz + 3 - z) });
    }
    safeAdd(level, { id: 'blanket', x: b.cx, z: b.cz + 3, rot: 0 });
    safeAdd(level, { id: 'peachtin', x: b.cx + 1, z: b.cz + 3, rot: 0 });
    return level;
  },

  // 32 (hotel:late) – Den tomme festsalen under: lange hvite konferansebord dekket for hundre gjester, og Den Høye ved høysetet.
  32(rand, name, opts) {
    const { level, box: b } = buildOverlook({ theme: 'hotel', variant: 'late', shape: 'ring', w: 66, h: 40, floor: 4.5, height: 10.0, fog: 0.24, ...opts, name });
    for (const z of [b.cz - 6, b.cz + 6]) {
      for (let x = b.bx0 + 5; x <= b.bx1 - 5; x += 5) {
        safeAdd(level, { id: 'classictable', x, z, rot: 0 });
        safeAdd(level, { id: 'tablelamplit', x, z, rot: 0 });
        safeAdd(level, { id: 'cafechair', x, z: z - 2, rot: 0 });
        safeAdd(level, { id: 'cafechair', x, z: z + 2, rot: 2 });
      }
    }
    safeAdd(level, { id: 'tallone', x: b.bx1 - 3, z: b.cz, rot: 3, vanish: true });
    return level;
  },

  // 33 (backrooms:damp) – Søyleavgrunnen: smal viadukt over en tåkete skog av monumentale gule søyler og én opplyst øy i bunnen.
  33(rand, name, opts) {
    const { level, box: b } = buildOverlook({ theme: 'backrooms', variant: 'damp', shape: 'bridge', w: 66, h: 42, floor: 5.0, height: 11.0, fog: 0.38, bright: 1.05, hallLamp: 8, ...opts, name });
    for (let x = b.bx0 + 3; x <= b.bx1 - 3; x += 7) {
      for (let z = b.z0 + 3; z <= b.z1 - 3; z += 7) {
        if (Math.abs(z - b.cz) <= 3 || (Math.abs(x - b.cx) <= 4 && Math.abs(z - (b.cz + 10)) <= 4)) continue;
        level.tiles[z * level.w + x] = TILE.PILLAR;
      }
    }
    addBlock(level, b.cx - 3, b.cz + 8, b.cx + 3, b.cz + 13, 3);
    level.lights[(b.cz + 10) * level.w + b.cx] = LIGHT.ON;
    safeAdd(level, { id: 'desk', x: b.cx, z: b.cz + 10, rot: 2 });
    safeAdd(level, { id: 'desklamp', x: b.cx, z: b.cz + 10, rot: 2 });
    safeAdd(level, { id: 'woodenchair', x: b.cx, z: b.cz + 9, rot: 0 });
    return level;
  },

  // 34 (subway:transfer) – Det dype T-banesporet: gangbro over en utilgjengelig perrong med full T-banevogn og patruljerende Høye.
  34(rand, name, opts) {
    const { level, box: b } = buildOverlook({ theme: 'subway', variant: 'transfer', shape: 'north', w: 68, h: 40, floor: 4.5, height: 9.5, fog: 0.25, bright: 1.15, ...opts, name });
    paintBelow(level, b.bx0, b.bz0, b.bx1, b.bz0 + 10, FINISH.TILES);
    addBlock(level, b.bx0, b.bz0 + 11, b.bx1, b.bz1, 0); // spornivå
    addBlock(level, b.bx0, b.bz0, b.bx1, b.bz0 + 9, 8); // perrong 0,8 m over sporet
    safeAdd(level, { id: 'subwaycar', x: b.cx - 9, z: b.bz0 + 14, rot: 0 });
    safeAdd(level, { id: 'subwaycar', x: b.cx + 9, z: b.bz0 + 14, rot: 0 });
    for (let x = b.bx0 + 4; x <= b.bx1 - 4; x += 8) {
      safeAdd(level, { id: 'indoorbench', x, z: b.bz0 + 4, rot: 0 });
      safeAdd(level, { id: 'turnstile', x, z: b.bz0 + 1, rot: 0 });
    }
    safeAdd(level, { id: 'cardmachine', x: b.bx0 + 4, z: b.bz0 + 7, rot: 1 });
    safeAdd(level, { id: 'tallone', x: b.bx0 + 5, z: b.bz0 + 8, rot: 1, vista: { kind: 'patrol', x0: b.bx0 + 4, z0: b.bz0 + 8, x1: b.bx1 - 4, z1: b.bz0 + 8, speed: 0.85, pause: 2.8, baseY: 0.8 } });
    return level;
  },

  // 37 (airport:fog) – Tåkehallen på flyplassen: høy gangbro med utsikt over en tåkete bagasjehall med karusell, bagasjevogner og lyktestolper.
  37(rand, name, opts) {
    const { level, box: b } = buildOverlook({ theme: 'airport', variant: 'fog', shape: 'south', w: 66, h: 40, floor: 4.5, height: 10.5, fog: 0.42, bright: 1.15, ...opts, name });
    safeAdd(level, { id: 'carousel', x: b.cx, z: b.bz0 + 10, rot: 0 });
    for (let x = b.bx0 + 5; x <= b.bx1 - 5; x += 8) {
      safeAdd(level, { id: 'luggagecart', x, z: b.bz0 + 4, rot: 0 });
      safeAdd(level, { id: 'stanchion', x: x + 2, z: b.bz0 + 16, rot: 0 });
    }
    safeAdd(level, { id: 'lotlamp', x: b.bx0 + 6, z: b.bz0 + 10, rot: 0 });
    safeAdd(level, { id: 'lotlamp', x: b.bx1 - 6, z: b.bz0 + 10, rot: 0 });
    safeAdd(level, { id: 'tallone', x: b.cx - 10, z: b.bz0 + 12, rot: 0, vanish: true });
    return level;
  },

  // 39 (garage:wet) – Babbdi-byen i betong: høy S-viadukt over en nedsenket brutalistisk miniatyrby med betongtårn, gatelykter og biler.
  39(rand, name, opts) {
    const { level, box: b } = buildOverlook({ theme: 'garage', variant: 'wet', shape: 'zigzag', w: 70, h: 44, floor: 5.5, height: 12.0, fog: 0.22, bright: 1.2, hallLamp: 7, ...opts, name });
    // Brutalistiske blokk-tårn i ulike høyder (Babbdi-følelse) nede i bykløften.
    addBlock(level, b.bx0 + 2, b.cz + 3, b.bx0 + 7, b.cz + 9, 28);
    addBlock(level, b.bx0 + 10, b.cz + 6, b.bx0 + 15, b.cz + 13, 36);
    addBlock(level, b.cx + 5, b.z0 + 3, b.cx + 10, b.z0 + 9, 32);
    addBlock(level, b.cx + 13, b.z0 + 5, b.cx + 18, b.z0 + 12, 24);
    addBlock(level, b.bx0 + 4, b.z0 + 12, b.bx0 + 8, b.z0 + 17, 22);
    addBlock(level, b.bx1 - 9, b.cz - 5, b.bx1 - 4, b.cz + 2, 34);
    // Gatelykter og parkerte biler i smugene mellom tårnene.
    safeAdd(level, { id: 'streetlamp', x: b.bx0 + 9, z: b.cz + 4, rot: 0 });
    safeAdd(level, { id: 'streetlamp', x: b.cx + 12, z: b.z0 + 10, rot: 0 });
    safeAdd(level, { id: 'smallcar', x: b.bx0 + 12, z: b.cz + 3, rot: 1 });
    safeAdd(level, { id: 'coveredcar', x: b.cx + 7, z: b.z0 + 12, rot: 3 });
    safeAdd(level, { id: 'tallone', x: b.cx + 7, z: b.z0 + 6, rot: 0, vanish: true }); // står på taket av et av tårnene!
    return level;
  },

  // 40 (office:gutted) – Det gjengrodde kontorlandskapet: mezzanin over et ribbet kontor der gress og trær vokser rundt gamle pulter.
  40(rand, name, opts) {
    const { level, box: b } = buildOverlook({ theme: 'office', variant: 'gutted', shape: 'ring', w: 66, h: 40, floor: 4.5, height: 10.0, fog: 0.25, ...opts, name });
    paintBelow(level, b.bx0, b.bz0, b.bx1, b.bz1, FINISH.LAWN);
    for (let x = b.bx0 + 4; x <= b.bx1 - 4; x += 8) {
      for (let z = b.bz0 + 4; z <= b.bz1 - 4; z += 7) {
        safeAdd(level, { id: 'desk2', x, z, rot: 0 });
        safeAdd(level, { id: 'retropcdesktop', x, z, rot: 0 });
        safeAdd(level, { id: 'officechair', x, z: z + 2, rot: 2, tip: (x + z) % 3 === 0 ? TIP.LEFT : 0 });
      }
    }
    for (const [dx, dz] of [[-12, 0], [0, -6], [12, 2], [4, 7]]) {
      safeAdd(level, { id: 'pottedtree', x: b.cx + dx, z: b.cz + dz, rot: 0 });
    }
    return level;
  },

  // 44 (backrooms:dim) – Den nedsenkede labyrinten: høy gangbro rett over en hel gul miniatyrlabyrint der Den Høye patruljerer nede.
  44(rand, name, opts) {
    const { level, box: b } = buildOverlook({ theme: 'backrooms', variant: 'dim', shape: 'bridge', w: 66, h: 42, floor: 4.5, height: 9.5, fog: 0.28, bright: 1.15, ...opts, name });
    // Lave labyrintvegger (2,4 m) nede i salen så hele mønsteret synes ovenfra.
    for (let x = b.bx0 + 3; x <= b.bx1 - 3; x += 6) {
      addBlock(level, x, b.z0 + 2, x, b.cz - 4, 24);
      addBlock(level, x + 3, b.cz + 4, x + 3, b.z1 - 2, 24);
    }
    for (let x = b.bx0 + 3; x <= b.bx1 - 9; x += 12) {
      addBlock(level, x, b.z0 + 7, x + 4, b.z0 + 7, 24);
      addBlock(level, x + 3, b.z1 - 7, x + 7, b.z1 - 7, 24);
    }
    safeAdd(level, { id: 'tallone', x: b.bx0 + 5, z: b.z0 + 5, rot: 1, vista: { kind: 'patrol', x0: b.bx0 + 5, z0: b.z0 + 5, x1: b.bx1 - 5, z1: b.z0 + 5, speed: 0.9, pause: 2.0 } });
    return level;
  },

  // 47 (pool:cathedral) – Stormbassenget: høy Poolrooms-balkong over VILLE kryssbølger (Wildness) der fiskebåten seiler forbi og forsvinner!
  47(rand, name, opts) {
    const { level, box: b } = buildOverlook({
      theme: 'pool', variant: 'cathedral', shape: 'north', w: 72, h: 44, floor: 4.8, height: 12.0,
      fog: 0.22, bright: 1.25, hang: 4.0, waves: 4, wildWaves: true, poolGlow: '#3ec4d6', hallLamp: 6, ...opts, name,
    });
    fillWater(level, b.bx0 - 1, b.bz0 - 1, b.bx1 + 1, b.z1 - 1, 24);
    // Monumentale Poolrooms-søyler langs sørsiden og mørke inn-/utløpsportaler i hver ende.
    for (let x = b.bx0 + 4; x <= b.bx1 - 4; x += 8) {
      level.tiles[(b.z1 - 3) * level.w + x] = TILE.PILLAR;
    }
    // Fiskebåten som seiler tvers over de ville bølgene, stamper og ruller, og forsvinner i disen i øst!
    safeAdd(level, {
      id: 'boat', x: b.cx, z: b.cz + 6, rot: 1, scale: 0.72,
      vista: { kind: 'sail', x0: b.bx0 + 2, z0: b.cz + 6, x1: b.bx1 - 2, z1: b.cz + 6, speed: 2.2, pause: 5.5, phase: 2.5 },
    });
    // Et par baderinger og ender som gynger vilt i bølgene.
    safeAdd(level, { id: 'ringpink', x: b.cx - 10, z: b.cz + 1, rot: 0, vista: { kind: 'bob', phase: 0.4 } });
    safeAdd(level, { id: 'ringyellow', x: b.cx + 11, z: b.cz + 10, rot: 0, vista: { kind: 'bob', phase: 2.1 } });
    safeAdd(level, { id: 'dryduck', x: b.cx - 3, z: b.cz + 12, rot: 0, vista: { kind: 'circle', cx: b.cx - 3, cz: b.cz + 11, r: 2.2, speed: 0.4, water: true } });
    return level;
  },
};
