// Nivå 34 i Noclip, høybanestasjonen ute i betongbyen (subway:transfer): man kommer ut fra en brutalistisk
// stasjonshall og ut på en høy, detaljert betongviadukt mellom tårnene – med nedsunkne spor på begge sider,
// ekte T-baneskinner, sikkerhetskanter, ribbet betongtak på tunge midtsøyler, kontaktledningsportaler, to stille
// T-banevogner, avgangstavler, benker og en kryssende himmelbro høyt over perrongen. Ren logikk.
import { FINISH } from '../core/finishes.js';
import { airLevel, room, opening, deck, each, put, slabUnder, KIT } from './city-kit.js';

export const VIADUCT = Object.freeze({
  W: 112, H: 60,
  FLOOR: 20, // dm (2,0 m): perrongen i høyde med gangene
  TRACK: 16, // dm (1,6 m): nedsunkne spor på nord- og sørsiden av perrongen
  ROOF: 58, // dm
  WEST: [7, 19, 20, 41], // stasjonshall i vest
  EAST: [91, 19, 104, 41], // stasjonshall i øst
  PLAT: [21, 25, 90, 35], // midtperrongen
  TRACK_N: [21, 20, 90, 24], // nordre sporkasse
  TRACK_S: [21, 36, 90, 40], // søndre sporkasse
  BAND: [26, 34],
});

const m = (dm) => dm / 10;

function structure(blocks) {
  const { PLAT, TRACK_N, TRACK_S, WEST, EAST } = VIADUCT;
  blocks.push(slabUnder(PLAT), slabUnder(TRACK_N), slabUnder(TRACK_S));
  // Kraftige betong-viaduktpilarer med tverrbjelker helt ned til gatene.
  for (let x = PLAT[0] + 5; x <= PLAT[2] - 5; x += 16) {
    blocks.push([x - 1.3, KIT.GROUND, 28.5, x + 1.3, -2.2, 31.5, 2]);
    blocks.push([x - 1.5, -2.2, 20, x + 1.5, -0.4, 40, 2]);
  }
  // Lave støyskjermer / betongkanter ytterst langs nordre og søndre spor.
  blocks.push(
    [PLAT[0], 1.6, TRACK_N[1] - 0.15, PLAT[2] + 1, 2.75, TRACK_N[1] + 0.2, 2],
    [PLAT[0], 1.6, TRACK_S[3] + 0.8, PLAT[2] + 1, 2.75, TRACK_S[3] + 1.15, 2],
  );
  // Ribbet brutalistisk stasjonstak over midtperrongen (lang bjelke + tverribber på tunge T-søyler).
  const top = m(VIADUCT.FLOOR) + 4.1;
  blocks.push([26, top, 25.8, 86, top + 0.34, 35.2, 2]);
  for (let x = 28; x <= 84; x += 7) {
    blocks.push([x - 0.2, top - 0.45, 25.8, x + 0.2, top, 35.2, 2]); // takribber
  }
  for (let x = 30; x <= 82; x += 13) {
    blocks.push([x - 0.28, m(VIADUCT.FLOOR), 29.7, x + 0.28, top - 0.9, 30.3, 2]);
    blocks.push([x - 0.32, top - 0.9, 28.4, x + 0.32, top - 0.45, 31.6, 2]); // søylehode
  }
  // Kontaktledningsportaler over begge sporene i endene av stasjonen.
  for (const gx of [23, 88]) {
    blocks.push([gx - 0.18, 1.6, 20.24, gx + 0.18, 7.3, 20.6, 2], [gx - 0.18, 1.6, 40.4, gx + 0.18, 7.3, 40.76, 2]);
    blocks.push([gx - 0.2, 7.3, 20.24, gx + 0.2, 7.7, 40.76, 2]);
  }
  // Tårn over stasjonshallene og langs bykløften, pluss en høy himmelbro tvers over stasjonen.
  const roof = m(VIADUCT.ROOF) + 0.4;
  blocks.push([0, roof, WEST[1] - 0.2, WEST[2] + 1.2, 54, WEST[3] + 1.2, 0], [EAST[0] - 0.2, roof, EAST[1] - 0.2, VIADUCT.W, 60, EAST[3] + 1.2, 0]);
  const near = [
    [28, KIT.GROUND, -18, 50, 62, 10, 0],
    [60, KIT.GROUND, -22, 84, 48, 8, 0],
    [32, KIT.GROUND, 48, 56, 54, 74, 0],
    [64, KIT.GROUND, 50, 88, 68, 76, 0],
  ];
  blocks.push(...near, [51, 24, 8, 55, 27.0, 50, 2]); // himmelbro høyt over viadukten
  return near.map(([x0, , z0, x1, , z1]) => [x0, z0, x1, z1]);
}

function furnish(level) {
  const { WEST, EAST, PLAT, TRACK_N, TRACK_S } = VIADUCT;
  // Skinnestrenger langs hele nordre og søndre sporkasse + sikkerhetslist langs perrongkantene.
  for (let x = PLAT[0] + 2; x <= PLAT[2] - 2; x += 4) {
    put(level, 'subwaytrack', x, TRACK_N[1] + 2, 0);
    put(level, 'subwaytrack', x, TRACK_S[1] + 2, 0);
    put(level, 'subwayedge', x, PLAT[1], 0);
    put(level, 'subwayedge', x, PLAT[3], 2);
  }
  // To tomme T-banevogner stående stille nede i sporkassene langs perrongen.
  put(level, 'subwaycar', 42, TRACK_N[1] + 2, 0);
  put(level, 'subwaycar', 70, TRACK_S[1] + 2, 2);
  // Avgangstavler, benker, søppelkasser og leskur langs midten av perrongen.
  for (const x of [34, 56, 78]) put(level, 'fids', x, 30, 1);
  for (let x = PLAT[0] + 8; x <= PLAT[2] - 8; x += 11) {
    put(level, 'indoorbench', x, 28, 2);
    put(level, 'indoorbench', x, 32, 0);
    put(level, 'trashcan', x + 4, 30, 0);
  }
  // Sperreporter, billettautomater, klokke og benker i stasjonshallene.
  for (const [hx0, hz0, hx1, hz1] of [WEST, EAST]) {
    const cx = (hx0 + hx1) >> 1;
    for (let z = hz0 + 4; z <= hz1 - 4; z += 4) put(level, 'turnstile', cx, z, 1);
    put(level, 'cardmachine', hx0 + 2, hz0 + 3, 1);
    put(level, 'cardmachine', hx0 + 2, hz1 - 3, 1);
    put(level, 'indoorbench', hx1 - 2, hz1 - 3, 3);
    put(level, 'trashcan', hx1 - 2, hz0 + 3, 0);
  }
}

/** 34: høybanestasjon ute på viadukt i betongbyen. */
export function viaductLevel(rand, name) {
  const { W, H, FLOOR, TRACK, ROOF, WEST, EAST, PLAT, TRACK_N, TRACK_S } = VIADUCT;
  const level = airLevel('subway', [W, H], m(ROOF), name);
  level.variant = 'transfer';
  room(level, WEST, { floor: FLOOR, ceil: ROOF, step: 6 });
  room(level, EAST, { floor: FLOOR, ceil: ROOF, step: 6 });
  opening(level, [WEST[2], 27, WEST[2], 33], FLOOR, ROOF - 8);
  opening(level, [EAST[0], 27, EAST[0], 33], FLOOR, ROOF - 8);
  deck(level, PLAT, FLOOR);
  deck(level, TRACK_N, TRACK);
  deck(level, TRACK_S, TRACK);
  each(level, PLAT, (x, z, i) => { level.finish[i] = FINISH.TILES; });
  each(level, TRACK_N, (x, z, i) => { level.finish[i] = FINISH.COURT; });
  each(level, TRACK_S, (x, z, i) => { level.finish[i] = FINISH.COURT; });
  const blocks = [];
  const near = structure(blocks);
  furnish(level);
  level.fog = 0.22;
  level.bright = 1.15;
  level.scene = 'city-viaduct';
  level.seamBand = VIADUCT.BAND;
  level.flight = {
    floor: m(FLOOR), roof: m(ROOF), ground: KIT.GROUND,
    halls: [WEST, EAST], keep: [PLAT, TRACK_N, TRACK_S, ...near], blocks,
  };
  level.spawn = { x: WEST[0] + 1.5, z: (VIADUCT.BAND[0] + VIADUCT.BAND[1]) / 2, a: -Math.PI / 2 };
  void rand;
  return level;
}
