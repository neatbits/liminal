// Nivå 19 i Noclip, passasjen i gullys (brev 19: «I think the lights are following me … When I stop, the one behind me flickers»): en
// lang, høy handlepassasje med glasskuppel på midten og smijernsbuer under taket. Sola står lavt inn gjennom vinduene i sørveggen og
// legger striper over gulvet. Langs nordsiden er butikkene stengt med rullegitter, noen halvveis oppe; midt i passasjen står trær i
// krukker, benker og gamle lyktestolper, en stengt iskiosk og en fontene under kuppelen. Lampene følger etter: de tennes der man går og
// slukker bak (followLights), og står man stille, trekker båndet bak en pusten (lightsBreathe, world/follow-breath.js).
// Kassa på disken utenfor kaffebaren er sperretingen. Ren logikk.
import { TILE, LIGHT } from '../core/level.js';
import { SHOPFRONT } from '../core/shopfronts.js';
import { FINISH } from '../core/zones.js';
import { dressShop } from './mall-shops.js';
import { hall, put, fit, slab, lamp, windowRow } from './scene-kit.js';

// Små stengte glassbutikker langs nordsiden av passasjen (relativt til x0): [dx0, dx1, style].
const GLASS_SHOPS = [
  [6, 10, 7], [28, 32, 4], [44, 48, 3], [62, 66, 6], [80, 84, 8],
];

export const PASSAGE = {
  SIZE: [118, 26], HEIGHT: 7.5,
  SHOPS: 8, // z: raden med butikkfronter (rullegitrene står i raden etter)
  MID: 16, // z: midtlinja med trærne
  DOME: [51, 66], // x: kuppelen (core/mall-roof.js finner den selv fra det høye taket); fontenen midt under
};

/** 19: passasjen. */
export function passageLevel(rand, name, { margin = 8 } = {}) {
  const { SIZE, HEIGHT, SHOPS, MID, DOME } = PASSAGE;
  const { level, x0, x1, z0, z1 } = hall('mall', SIZE, HEIGHT, name, margin);
  slab(level, x0, z0, x1, SHOPS, TILE.WALL);
  windowRow(level, level.h - 1, x0, x1, 3);
  const front = SHOPS + 1;
  // Små stengte glassbutikker bak speilende glassvindu og låst glassdør, vekslende med tette rullegitre.
  const shops = GLASS_SHOPS.map(([dx0, dx1, style]) => [x0 + dx0, x0 + dx1, style]).filter(([sx0, sx1]) => sx0 >= x0 + 1 && sx1 <= x1 - 2);
  for (const [sx0, sx1, style] of shops) glassShop(level, sx0, sx1, SHOPS, style);
  // Butikkfrontene: tette, helt stengte rullegitre der det ikke er glassbutikk (noen med skiltet slukket).
  for (let x = x0 + 2, k = 0; x + 1 <= x1 - 1; x += 4, k++) {
    if (x === x1 - 7) continue; // her henger exit-skiltet
    if (shops.some(([sx0, sx1]) => x + 1 >= sx0 - 1 && x - 1 <= sx1 + 1)) continue;
    fit(level, 'shutter', x, front, 0, { v: (k * 3) % 8, state: k % 5 === 3 ? 2 : 0 });
  }
  put(level, 'exitsign', x1 - 7, front, 0);
  // Midtlinja: trær i krukker med benker vendt ut mot hver side, lyktestolper mellom, og fontenen under kuppelen.
  const dc = Math.floor((DOME[0] + DOME[1]) / 2);
  for (let x = x0 + 6; x <= x1 - 4; x += 8) {
    if (Math.abs(x - dc) < 7) continue;
    fit(level, 'pottedtree', x, MID, 0);
    fit(level, 'mallbench', x, MID - 2, 2);
    fit(level, 'mallbench', x, MID + 2, 0);
    fit(level, 'gardenlamp', x + 4, MID, 0);
  }
  fit(level, 'fountain', dc, MID, 0);
  for (const [dx, dz, rot] of [[0, -4, 0], [0, 4, 2], [-4, 0, 3], [4, 0, 1]]) fit(level, 'mallbench', dc + dx, MID + dz, rot);
  fit(level, 'malldirectory', dc - 6, MID, 3);
  fit(level, 'mallclock', dc + 6, MID, 0);
  // En stengt iskiosk i vestenden, kafébord utenfor en av butikkene, telefonkiosker og en og annen søppelkasse.
  fit(level, 'icecream', x0 + 10, z1 - 3, 0);
  for (const x of [x0 + 36, x0 + 76]) fit(level, 'payphone', x, z1, 2);
  // Kaffebaren med gitteret halvveis oppe: disken er trukket fram, og kassa står på den (sperretingen).
  put(level, 'counter', x0 + 22, front + 1, 0);
  put(level, 'register', x0 + 22, front + 1, 0, { gateSpot: true });
  for (const x of [x0 + 26, x0 + 29]) {
    fit(level, 'cafetable', x, front + 2, 0);
    fit(level, 'cafechair', x - 1, front + 2, 1);
    fit(level, 'cafechair', x + 1, front + 2, 3);
  }
  for (const x of [x0 + 20, x0 + 70, x0 + 92]) fit(level, 'trashcan', x, z1, 0);
  // Lampene langs passasjen i to rader; noen blafrer (brevet). Sola gjør resten.
  for (let x = x0 + 3; x <= x1; x += 6) {
    for (const z of [front + 3, z1 - 3]) if (level.tiles[z * level.w + x] === TILE.FLOOR) lamp(level, x, z, (x * 7 + z) % 9 === 2 ? LIGHT.FLICKER : LIGHT.ON);
  }
  level.soundSpots = [{ kind: 'mallmuzak', x: dc, y: 5, z: front + 1, level: 0.4 }];
  level.seamBand = [front + 2, z1];
  level.spawn = { ...level.spawn, z: MID + 0.5 };
  // Scenene får ingen mutasjoner (gen/noclip-ambience.js), så følgelyset fra gen/noclip-mutations.js settes her.
  level.followLights = true;
  level.lightsBreathe = true;
  return level;
}

/** En liten stengt butikk bak glassvindu og låst glassdør langs nordsiden av passasjen. */
function glassShop(level, sx0, sx1, frontZ, style) {
  const [rz0, rz1] = [frontZ - 5, frontZ - 1];
  slab(level, sx0, rz0, sx1, rz1, TILE.FLOOR, 0, 34);
  for (let z = rz0; z <= rz1; z++) for (let x = sx0; x <= sx1; x++) level.finish[z * level.w + x] = FINISH.TILES;
  for (let x = sx0; x <= sx1; x++) level.meta[frontZ * level.w + x] = SHOPFRONT | (style << 2);
  dressShop(level, { x0: sx0, x1: sx1, z0: rz0, z1: rz1, front: frontZ }, style, false); // montrene lyser
  // Hos skredderen er lampen i ferd med å ryke; man skal kunne se inn i alle.
  lamp(level, Math.floor((sx0 + sx1) / 2), rz0 + 2, style === 6 ? LIGHT.FLICKER : LIGHT.ON);
}
