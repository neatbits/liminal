// Nivå 26 i Noclip, badelandet (brev 26: «a speaker in the ceiling above a pool, saying my name to the water»): en tropisk grotte med
// en lagune som går grunt ut fra en strand i vest, en øy med palmer midt i, en gangbro ut til den, en foss i nord og kunstige fjellblokker langs
// kantene. Lyset kommer mest fra under vannet. Ute i vannet står en høyttaler på en stang og mumler for seg selv; i livredderbua i
// nordøst står mikrofonen (sperretingen) – når man bruker den, blir høyttaleren stille (hush). Ren logikk.
import { TILE, LIGHT } from '../core/level.js';
import { DOOR } from '../core/doors.js';
import { CORNER, setCorner } from '../core/corners.js';
import { LOOKS } from '../core/looks.js';
import { hall, put, fit, slab, door, lamp } from './scene-kit.js';

export const WATERPARK = {
  SIZE: [86, 40], HEIGHT: 6.0,
  LAGOON: { x0: 16, x1: 62, z0: 6, z1: 33, depth: 12, deep: 18, dive: 26 },
  BEACH: 6, // ruter fra vestkanten der bunnen stiger opp mot stranden
  ISLAND: { x0: 34, x1: 44, z0: 15, z1: 24 },
  BRIDGE: [38, 39], // x: gangbroen fra nord ut til øya
  BOOTH: { x0: 68, x1: 74, z0: 3, z1: 8 },
  TUNNEL: { x0: 64, x1: 66, z0: 20, z1: 24, y: -0.65 }, // nedsenket grottevegg man må dykke under for å nå utgangen
  EXIT_POOL: { x0: 67, x1: 72, z0: 16, z1: 31, depth: 24 },
  SPEAKER: [50, 20],
  FALL: [27, 7], // fossen ved nordkanten av lagunen, med vannet mot sør
};

/** 26: lagunen, øya, stranden, livredderstolen og bua med mikrofonen. */
export function waterparkLevel(rand, name, { margin = 8 } = {}) {
  const { SIZE, HEIGHT, LAGOON, BEACH, ISLAND, BRIDGE, SPEAKER, FALL } = WATERPARK;
  const { level, x0, x1, z0, z1 } = hall('pool', SIZE, HEIGHT, name, margin);
  const { x0: lx0, x1: lx1, z0: lz0, z1: lz1 } = LAGOON;
  slab(level, lx0, lz0, lx1, lz1, TILE.WATER);
  for (let z = lz0; z <= lz1; z++) {
    for (let x = lx0; x <= lx1; x++) {
      const beach = x - lx0 < BEACH ? Math.round(LAGOON.depth * (x - lx0 + 1) / (BEACH + 1)) : 0;
      const nearDive = x >= lx1 - 6 && z >= WATERPARK.TUNNEL.z0 - 2 && z <= WATERPARK.TUNNEL.z1 + 2;
      const nearIsland = x >= ISLAND.x0 - 3 && x <= ISLAND.x1 + 3 && z >= ISLAND.z0 - 3 && z <= ISLAND.z1 + 3;
      level.depths[z * level.w + x] = beach || (nearDive ? LAGOON.dive : nearIsland ? LAGOON.deep : LAGOON.depth);
    }
  }
  // Hjørnene av lagunen rundet av med skrå dekkkanter, så de blir jevne skrålinjer uten trappetrinn.
  for (const [cx, cz, sx, sz] of [[lx0, lz0, 1, 1], [lx1, lz0, -1, 1], [lx0, lz1, 1, -1], [lx1, lz1, -1, -1]]) {
    for (let k = 0; k < 4; k++) for (let j = 0; j < 4 - k; j++) slab(level, cx + sx * k, cz + sz * j, cx + sx * k, cz + sz * j, TILE.FLOOR);
    for (let k = 0; k < 4; k++) setCorner(level, cx + sx * k, cz + sz * (3 - k), CORNER.ANGLED);
  }
  slab(level, ISLAND.x0, ISLAND.z0, ISLAND.x1, ISLAND.z1, TILE.FLOOR);
  slab(level, BRIDGE[0], lz0, BRIDGE[1], ISLAND.z0 - 1, TILE.FLOOR);
  // Avrundede hjørner på øya og myke overganger der gangbroen møter land og øya.
  for (const [ix, iz] of [[ISLAND.x0, ISLAND.z0], [ISLAND.x1, ISLAND.z0], [ISLAND.x0, ISLAND.z1], [ISLAND.x1, ISLAND.z1]]) {
    setCorner(level, ix, iz, CORNER.ROUND);
  }
  for (const [bx, bz] of [[BRIDGE[0] - 1, lz0], [BRIDGE[1] + 1, lz0], [BRIDGE[0] - 1, ISLAND.z0 - 1], [BRIDGE[1] + 1, ISLAND.z0 - 1]]) {
    setCorner(level, bx, bz, CORNER.ROUND);
  }
  island(level);
  put(level, 'waterfall', FALL[0], FALL[1], 0);
  for (let x = lx0 + 8; x < lx1 - 4; x += 12) for (const z of [lz0 + 4, lz1 - 4]) lamp(level, x, z); // taklys over vannet
  rocks(level);
  deck(level, x0, x1, z0, z1);
  booth(level);
  diveChamber(level, x1, z1);
  put(level, 'paspeaker', SPEAKER[0], SPEAKER[1], 3);
  // Høyttaleren mumler (heismusikk som en kunngjøring langt borte); mikrofonen gjør den stille. Fossen bruser ved nordkanten.
  level.soundSpots = [
    { kind: 'mallmuzak', x: SPEAKER[0] + 0.5, y: 3.7, z: SPEAKER[1] + 0.5, level: 1, hush: true },
    { kind: 'jets', x: FALL[0] + 0.5, y: 1.5, z: FALL[1] + 1.5, level: 0.9 },
  ];
  // Varme fliser og varmt lys over den turkise lagunen, som et badeland i en grotte (fargen på lyset under vannet: POOL_GLOWS i gen/noclip-ambience.js).
  level.look = LOOKS.pool.findIndex((l) => l.label === 'Sand');
  level.tint = 'warm';
  level.fog = 0.45;
  level.seamBand = [17, 32];
  level.spawn = { ...level.spawn, z: 20.5 };
  return level;
}

/** Øya: palmer, to steinblokker og to solsenger under palmene. */
function island(level) {
  const { x0, x1, z0, z1 } = WATERPARK.ISLAND;
  for (const [x, z, id] of [[x0 + 1, z0 + 1, 'pottedpalm'], [x1 - 1, z0 + 2, 'pottedpalm'], [x0 + 2, z1 - 1, 'palmplant'], [x1 - 2, z1 - 1, 'pottedpalm'], [x0 + 5, z0 + 5, 'pottedtree']]) fit(level, id, x, z, (x + z) % 4);
  fit(level, 'rock', x1 - 1, z0 + 1, 0, { v: 1 });
  fit(level, 'rock', x1 - 1, z0 + 3, 1, { v: 2 });
  fit(level, 'deckchair', x0 + 4, z1, 2);
  fit(level, 'deckchair', x0 + 6, z1, 2);
  lamp(level, x0 + 3, z0 + 4);
  lamp(level, x1 - 3, z1 - 3, LIGHT.FLICKER);
}

/** De kunstige fjellblokkene: i vannet langs kantene av lagunen og ved øya, og noen store på dekket langs veggene. */
function rocks(level) {
  const { x0, x1, z0, z1 } = WATERPARK.LAGOON;
  const isl = WATERPARK.ISLAND;
  const spots = [[x0 + 7, z0 + 1, 0], [x0 + 15, z0 + 1, 1], [x0 + 30, z0 + 1, 2], [x1 - 3, z0 + 5, 0], [x1 - 1, z0 + 12, 1], [x1 - 1, z1 - 8, 2], [x1 - 6, z1 - 1, 0],
    [x0 + 24, z1 - 1, 1], [x0 + 12, z1 - 1, 2], [isl.x0 - 2, isl.z0 + 2, 0], [isl.x0 - 2, isl.z1 - 2, 1], [isl.x1 + 2, isl.z1, 2], [isl.x0 + 4, isl.z1 + 2, 0]];
  for (const [x, z, v] of spots) fit(level, 'rockpool', x, z, 2 * ((x + z) % 2), { v });
  // Badeleker som flyter.
  for (const [id, x, z] of [['ringpink', x0 + 9, z0 + 8], ['ringyellow', x0 + 20, z0 + 20], ['flamingo', x0 + 38, z0 + 6], ['donut', x0 + 40, z1 - 5], ['ringmelon', x0 + 14, z1 - 4]]) fit(level, id, x, z, 0);
}

/** Dekket: stranden med solsenger og palmer i vest, livredderstolen i sør, benker og dusjer langs veggene og lysene. */
function deck(level, x0, x1, z0, z1) {
  const { LAGOON } = WATERPARK;
  for (let z = z0 + 4; z <= z1 - 4; z += 3) fit(level, 'deckchair', x0 + 2, z, 1);
  for (const z of [z0 + 2, z1 - 1]) for (let x = x0 + 1; x <= x0 + 6; x += 5) fit(level, 'pottedpalm', x, z, 0);
  fit(level, 'lifeguard', 40, z1 - 2, 2);
  fit(level, 'ringorange', 41, z1, 0);
  for (let x = LAGOON.x0 + 4; x <= LAGOON.x1; x += 9) fit(level, 'shower', x, z0, 0);
  for (let x = LAGOON.x0 + 8; x <= LAGOON.x1 - 6; x += 12) fit(level, 'indoorbench', x, z1, 2);
  // Realistiske klatrebare bassengstiger langs lagunekanten og på øya.
  for (const [x, z, rot] of [[48, LAGOON.z0 - 1, 0], [46, LAGOON.z1 + 1, 2], [WATERPARK.ISLAND.x1, 19, 3]]) {
    fit(level, 'swimladder', x, z, rot);
  }
  for (const [x, z] of [[x0 + 4, z0 + 3], [x0 + 4, z1 - 3], [28, z1 - 1], [52, z1 - 1], [28, z0 + 1], [52, z0 + 1]]) lamp(level, x, z);
}

/**
 * Østre grottekammer (bak en skillevegg som stenger helt over vann): eneste vei til utgangen er å dykke
 * gjennom den opplyste undervannspassasjen (TUNNEL) og klatre opp bassengstigene til utgangsterrassen.
 */
function diveChamber(level, x1, z1) {
  const { TUNNEL, EXIT_POOL, LAGOON } = WATERPARK;
  // Skillevegg som stenger østre grottekammer helt over vann (sør for livredderbua).
  slab(level, TUNNEL.x0, 12, x1, 13, TILE.WALL);
  slab(level, TUNNEL.x0, 12, TUNNEL.x1, z1, TILE.WALL);
  // Undervannspassasjen (x = 63..66, z = 20..24) + grottebassenget på innsiden (EXIT_POOL).
  slab(level, LAGOON.x1 + 1, TUNNEL.z0, TUNNEL.x1, TUNNEL.z1, TILE.WATER);
  for (let z = TUNNEL.z0; z <= TUNNEL.z1; z++) {
    for (let x = LAGOON.x1 + 1; x <= TUNNEL.x1; x++) level.depths[z * level.w + x] = LAGOON.dive;
  }
  slab(level, EXIT_POOL.x0, EXIT_POOL.z0, EXIT_POOL.x1, EXIT_POOL.z1, TILE.WATER);
  for (let z = EXIT_POOL.z0; z <= EXIT_POOL.z1; z++) {
    for (let x = EXIT_POOL.x0; x <= EXIT_POOL.x1; x++) level.depths[z * level.w + x] = EXIT_POOL.depth;
  }
  level.diveCeilings = [{ ...TUNNEL }];
  // Opplyste bunnlys leder blikket rett gjennom undervannstunnelen.
  for (const x of [LAGOON.x1 - 1, TUNNEL.x0 + 1, EXIT_POOL.x0 + 1]) put(level, 'basinlight', x, 22, 0);
  // Klatrebare bassengstiger opp til utgangsterrassen i øst + stemningslys i kammeret.
  fit(level, 'swimladder', EXIT_POOL.x1 + 1, 20, 1);
  fit(level, 'swimladder', EXIT_POOL.x1 + 1, 26, 1);
  fit(level, 'pottedpalm', x1 - 1, 15, 0);
  fit(level, 'pottedpalm', x1 - 1, z1 - 1, 0);
  for (const [x, z] of [[70, 22], [75, 18], [75, 28]]) lamp(level, x, z);
}

/** Livredderbua i nordøst: et lite rom med en pult, mikrofonen, telefonen, radioen og en tavle med vaktlista. */
function booth(level) {
  const { x0, x1, z0, z1 } = WATERPARK.BOOTH;
  slab(level, x0 - 1, z0 - 1, x1 + 1, z1 + 1, TILE.WALL);
  slab(level, x0, z0, x1, z1, TILE.FLOOR, 0, 28);
  door(level, x0 - 1, z1 - 1, DOOR.OPEN);
  put(level, 'moderndesk', x0 + 3, z0, 0);
  put(level, 'microphone', x0 + 3, z0, 0, { gateSpot: true });
  fit(level, 'deskphone', x0 + 4, z0, 0);
  fit(level, 'radio', x0 + 2, z0, 0);
  fit(level, 'officechair', x0 + 3, z0 + 1, 2);
  fit(level, 'corkboard', x1, z0 + 2, 1);
  fit(level, 'clipboard', x0 + 1, z1, 0);
  fit(level, 'ringorange', x1, z1, 0);
  lamp(level, x0 + 3, z0 + 2, LIGHT.FLICKER);
}
