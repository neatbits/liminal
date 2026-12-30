// Slutten på Noclip som et område (view3d/zones.js): bak døren i enden av gangen på nivå 100 kommer man rett inn i butikken – gjennom
// lagerveggen der firkanten var, uten svart skjerm. Butikken har forandret seg: lørdag ettermiddag (gen/noclip-ending.js), men tom.
// Ingen bak kassen og ingen biler på plassen utenfor (`deserted`, world/parking.js); lampen og kvitteringen ligger på disken.
// Brev 99: «If the store is empty, wait by the lamps.» Ren logikk.
import { TILE, LIGHT, LAYERS, createLevel } from '../core/level.js';
import { objectFits } from '../core/objects.js';
import { LAST_LEVEL } from './noclip-levels.js';
import { storeLevel, NOCLIP, STORE_ORIGIN } from './noclip.js';
import { saturdayStore, ENDING } from './noclip-ending.js';
import { SEAM, corridor, seamDoorX } from './zones.js';
import { END_SEAM } from './seam-kinds.js';
import { yawFromDir } from '../core/spawn.js';

export const END_STORE = {
  INDEX: LAST_LEVEL, // området etter nivå 100 (indeks 100)
  BELOW: 0, // gangen ligger i det åpne feltet bak lageret (z = STORE_ORIGIN.z + 27..29)
  LAMPS: [12, 18, 24, 30, 36, 42], // lysene i gangen bak lageret (x)
};

/** Butikken flyttet SEAM.S ruter østover (gangen inn ligger i de første kolonnene). */
function shifted(store) {
  const level = createLevel({ theme: store.theme, w: store.w + SEAM.S, h: store.h, height: store.height, name: store.name });
  for (let z = 0; z < store.h; z++) {
    for (let x = 0; x < store.w; x++) {
      for (const key of LAYERS) level[key][z * level.w + x + SEAM.S] = store[key][z * store.w + x];
    }
  }
  for (const key of ['sky', 'tint', 'bright', 'fog']) level[key] = store[key];
  if (store.storeExterior) {
    const e = store.storeExterior;
    level.storeExterior = { ...e, x0: e.x0 + SEAM.S, x1: e.x1 + SEAM.S, doorX: e.doorX + SEAM.S };
  }
  level.objects = store.objects.map((o) => ({ ...o, x: o.x + SEAM.S }));
  return level;
}

/** En gangrute: gulv med gangens tak, uten noe annet. */
function dig(level, x, z, light = false) {
  const i = z * level.w + x;
  for (const key of LAYERS) level[key][i] = 0;
  level.tiles[i] = TILE.FLOOR;
  level.ceilings[i] = END_SEAM.ceil;
  if (light) level.lights[i] = LIGHT.ON;
}

/**
 * Butikken som område nr. END_STORE.INDEX: { level, entry, exit: null, last, store, noReturn, seams, lift }. Gangen inn fra vest
 * (som gen/zones.js lager den, med døren der skjøten er) går langs baksiden av lageret og inn gjennom veggen der firkanten var.
 * Døren i butikkens kopi av gangen er vegg: man kommer ikke tilbake (noReturn, view3d/zones.js).
 */
export function endStoreZone() {
  const store = saturdayStore(storeLevel(), { changed: true });
  const mark = { x: STORE_ORIGIN.x + 20, z: STORE_ORIGIN.z + 24 }; // ruten foran firkanten (gen/noclip.js storeLevel)
  store.objects = store.objects.filter((o) => !['cashier', NOCLIP.MARK, 'sedan', 'smallcar'].includes(o.id));
  const level = shifted(store);
  level.deserted = true;
  const entry = mark.z + 3; // rett bak lagerveggen (inne på bakplenen, innelukket som mørk retur-gang)
  // Lukk rundt returgangen med vegger så den ikke åpner seg rett ut i bakplenen.
  const [mx0, mx1] = [mark.x - 1 + SEAM.S, mark.x + 1 + SEAM.S];
  for (let x = 0; x <= mx1 + 1; x++) {
    for (let z = entry - 1; z <= entry + END_SEAM.rows; z++) {
      const i = z * level.w + x;
      for (const key of LAYERS) level[key][i] = 0;
      level.tiles[i] = TILE.WALL;
    }
  }
  corridor(level, 0, SEAM.S - 1, entry, new Set(), END_SEAM);
  // Døren der skjøten er hører til nivå 100 (gen/zones.js endDoorway): her er den vegg, så gangen er stengt bak deg.
  level.tiles[(entry + 1) * level.w + seamDoorX(level, true)] = TILE.WALL;
  for (let x = SEAM.S; x <= mx1; x++) for (let r = 0; r < END_SEAM.rows; r++) dig(level, x, entry + r, r === 1 && END_STORE.LAMPS.includes(x));
  for (let x = mx0; x <= mx1; x++) for (let z = mark.z + 1; z < entry; z++) dig(level, x, z); // gjennom lagerveggen
  // Kvitteringen ved lampen på disken (brev 96: «Proof that I bought something on a Saturday»).
  const receipt = { id: 'receipt', x: ENDING.LAMP.x + SEAM.S, z: ENDING.LAMP.z, rot: 1 };
  if (objectFits(level, receipt, [...level.objects, receipt])) level.objects = [...level.objects, receipt];
  level.spawn = { x: 1.5, z: entry + 1.5, a: yawFromDir(1, 0) };
  return { level, entry, exit: null, last: true, store: true, noReturn: true, seams: { inn: END_SEAM.kind, out: null }, lift: 0 };
}

/** Lampen på disken i områdets koordinater: der man venter (gen/noclip-ending.js, view3d/noclip-ending.js). */
export const endLamp = () => ({ x: ENDING.LAMP.x + SEAM.S + 0.5, z: ENDING.LAMP.z + 0.5 });
