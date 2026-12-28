// Håndkomponerte miniscener («set-pieces») langs hovedruten på 27 Noclip-nivåer: 26 helt ulike blikkfang
// (TV-sirkel, telefonrad, forlatt sikkerhetsbord, sykehusseng i kjøpesenter, lampe-sirkel, stue i feil bygg,
// popkornhjørne, koffert-TV, piknik-øy, lesekrok, musikk-krok, arkadealter m.m.) — alltid under et tent taklys
// og uten å sperre gangveien. Ren logikk.
import { TILE, LIGHT, canHaveLight } from '../core/level.js';
import { objectFits } from '../core/objects.js';
import { footprintCells } from '../core/object-pose.js';
import { walkReach } from './zone-paths.js';
import { SEAM } from './zone-corridor.js';

/**
 * Nivå → miniscene (27 nivåer spredt gjennom hele reisen). Bare der den kan stå (takesVignette): ikke utendørs, landemerkene
 * 68/69/87, brev-scenene (gen/noclip-scenes.js), byen eller mezzaninen. Craft-rommene (gen/noclip-craft.js) kan ha en.
 */
export const VIGNETTE_PLAN = Object.freeze({
  10: 'waitingisland',
  11: 'duckring', // flyttet hit (før 5)
  13: 'livingroom',
  15: 'overgrown',
  16: 'limenparlor',
  17: 'phonebank',
  20: 'musiccorner',
  23: 'readingcorner',
  24: 'cafeisland', // flyttet hit (før 19)
  25: 'luggagetv',
  27: 'softmonolith',
  28: 'popcornstand', // flyttet hit
  31: 'wardbed',
  35: 'briefing',
  37: 'luggagetv',
  46: 'arcadeshrine',
  51: 'checkout',
  55: 'popcornstand',
  57: 'securitydesk',
  60: 'popcornstand',
  61: 'zenbench', // flyttet hit (før 53/98)
  73: 'musiccorner',
  80: 'briefing',
  84: 'overgrown',
  86: 'lampcircle',
  92: 'vendingnook',
});

/** Relativ plassering [dx, dz, id, rot] rundt sentrum (cx, cz). Hver del sjekkes med objectFits. */
const VIGNETTES = {
  limenparlor: [[0, 0, 'limenboard', 0], [0, 0, 'limenlamp', 0], [0, -1, 'classicarmchair', 0]],
  meeting: [[0, 0, 'table', 0], [0, 0, 'desklamp', 0], [-1, 0, 'officechair', 3], [1, 0, 'officechair', 1], [0, -1, 'officechair', 0], [0, 1, 'officechair', 2]],
  briefing: [[0, 0, 'table', 0], [0, 0, 'typewriter', 0], [-1, 0, 'foldingchair', 3], [1, 0, 'foldingchair', 1], [0, 1, 'foldingchair', 2]],
  tvcircle: [[0, 0, 'officechair', 0], [-1, -1, 'tv', 0], [1, -1, 'tv', 0], [-1, 1, 'tv', 2], [1, 1, 'tv', 2]],
  duckring: [[0, 0, 'woodenchair', 0], [-1, -1, 'dryduck', 0], [0, -1, 'dryduck', 0], [1, -1, 'dryduck', 0], [-1, 1, 'dryduck', 2], [0, 1, 'dryduck', 2], [1, 1, 'dryduck', 2]],
  queue: [[0, -1, 'displaytable', 0], [0, -1, 'register', 0], [-1, 0, 'stanchion', 0], [1, 0, 'stanchion', 0], [-1, 1, 'stanchion', 0], [1, 1, 'stanchion', 0]],
  luggage: [[0, 0, 'luggagecart', 0], [-1, 0, 'suitcase', 1], [1, 0, 'luggage', 3], [0, 1, 'suitcase', 0]],
  overgrown: [[0, 0, 'pottedpalm', 0], [-1, 0, 'leafyplant', 1], [1, 0, 'pothos', 2], [0, -1, 'yucca', 0], [0, 1, 'gardenbench', 2]],
  cafeisland: [[0, 0, 'pottedpalm', 0], [-1, 0, 'cafetable', 0], [1, 0, 'cafetable', 0], [0, -1, 'cafechair', 0], [0, 1, 'cafechair', 2]],
  arcadeshrine: [[0, -1, 'clawmachine', 0], [-1, -1, 'arcade2', 0], [1, -1, 'arcade2', 0], [0, 1, 'cafechair', 2]],
  softmonolith: [[0, 0, 'softpillar', 0], [-1, 0, 'softcube', 0], [1, 0, 'softcube', 0], [0, 1, 'tv', 2]],
  phonebank: [[-1, 0, 'table', 0], [-1, 0, 'deskphone', 0], [1, 0, 'table', 0], [1, 0, 'deskphone', 0], [0, 0, 'table', 0], [0, 0, 'deskphone', 0], [0, 1, 'officechair', 2]],
  lampcircle: [[0, 0, 'table', 0], [0, 0, 'tablelamplit', 0], [-1, 0, 'foldingchair', 3], [1, 0, 'foldingchair', 1], [0, -1, 'foldingchair', 0], [0, 1, 'foldingchair', 2]],
  classroom: [[-1, 0, 'table', 0], [1, 0, 'table', 0], [-1, 1, 'woodenchair', 2], [1, 1, 'woodenchair', 2], [0, -1, 'table', 0], [0, -1, 'binder', 0]],
  wardbed: [[0, 0, 'hospitalbed', 0], [-1, 0, 'foldingchair', 3], [1, 0, 'table', 0], [1, 0, 'tablelamplit', 0]],
  securitydesk: [[0, 0, 'table', 0], [0, 0, 'tv', 0], [-1, 0, 'table', 0], [-1, 0, 'mug', 0], [1, 0, 'alarmclock', 0], [0, 1, 'officechair', 2]],
  luggagetv: [[0, -1, 'tv', 0], [-1, -1, 'suitcase', 1], [1, -1, 'luggage', 3], [0, 1, 'indoorbench', 2]],
  picnic: [[0, 0, 'cafetable', 0], [0, 0, 'kettle', 0], [-1, 0, 'gardenbench', 3], [1, 0, 'pottedtree', 0], [0, 1, 'mug', 0]],
  clockshrine: [[0, 0, 'woodenchair', 0], [-1, 0, 'alarmclock', 0], [1, 0, 'alarmclock', 2], [0, -1, 'table', 0], [0, -1, 'typewriter', 0]],
  vendingnook: [[-1, -1, 'soda', 0], [1, -1, 'trashcan', 0], [0, 1, 'mallbench', 2]],
  livingroom: [[0, 1, 'plaidarmchair', 2], [0, -1, 'tv', 0], [-1, 0, 'table', 0], [-1, 0, 'tablelamplit', 0], [1, 0, 'pottedpalm', 0]],
  reception: [[0, 0, 'table', 0], [0, 0, 'deskbell', 0], [-1, 0, 'table', 0], [-1, 0, 'rolodex', 0], [1, 0, 'coffeebrewer', 0], [0, 1, 'officechair', 2]],
  laundry: [[0, 0, 'foldingchair', 0], [-1, 0, 'cardbox', 0], [1, 0, 'suitcase', 2], [0, -1, 'cardboxbig', 0], [0, 1, 'mug', 0]],
  popcornstand: [[0, -1, 'popcorn', 0], [-1, 1, 'cafetable', 0], [1, 1, 'cafechair', 2], [0, 1, 'cafechair', 2]],
  readingcorner: [[0, -1, 'smallbookshelf', 0], [0, 1, 'libraryarmchair', 2], [-1, 0, 'table', 0], [-1, 0, 'tablelamplit', 0], [1, 0, 'mug', 0]],
  waitingisland: [[0, 0, 'pottedpalm', 0], [-1, 0, 'cafechair', 1], [1, 0, 'cafechair', 3], [0, -1, 'cafechair', 2], [0, 1, 'watercooler', 0]],
  musiccorner: [[0, 0, 'table', 0], [0, 0, 'boombox', 0], [-1, 1, 'foldingchair', 0], [1, 1, 'foldingchair', 0], [0, -1, 'cardbox', 0]],
  checkout: [[0, -1, 'displaytable', 0], [0, -1, 'register', 0], [-1, 0, 'stanchion', 0], [1, 0, 'stanchion', 0], [1, -1, 'mug', 0]],
  zenbench: [[0, 0, 'gardenbench', 0], [-1, 0, 'pottedpalm', 0], [1, 0, 'leafyplant', 0], [0, -1, 'pothos', 0]],
};

const square = (r) => Array.from({ length: (2 * r + 1) ** 2 }, (_, k) => [(k % (2 * r + 1)) - r, Math.floor(k / (2 * r + 1)) - r]);

/**
 * Finner en fri 5×5-flate (eller 3×3 i trangere rom) nær midten av hovedveien mellom inngang og utgang. Finnes ingen (søylene
 * i parkeringshuset står hver tredje rute), holder det at scenens egne ruter (own: [dx, dz]) er frie.
 */
function findPatch(level, reach, midX, midZ, minX, maxX, own) {
  const taken = footprintCells(level);
  for (const cells of [square(2), square(1), own]) {
    const r = Math.max(...cells.map(([dx, dz]) => Math.max(Math.abs(dx), Math.abs(dz))));
    let best = null;
    let bestD = Infinity;
    for (let z = r + 1; z < level.h - r - 1; z++) {
      for (let x = Math.max(r + 1, minX + r); x <= Math.min(level.w - r - 2, maxX - r); x++) {
        const i = z * level.w + x;
        if (!reach[i] || level.tiles[i] !== TILE.FLOOR) continue;
        const d = Math.hypot(x - midX, z - midZ);
        if (d >= bestD) continue;
        const fy = level.floors[i];
        const clear = cells.every(([dx, dz]) => {
          const j = (z + dz) * level.w + x + dx;
          return level.tiles[j] === TILE.FLOOR && level.floors[j] === fy && !taken.has(j);
        });
        if (clear) [best, bestD] = [[x, z], d];
      }
    }
    if (best) return best;
  }
  return null;
}

/**
 * Kan nivået få en miniscene? Ikke de håndbygde (brev-scenene, byen: level.scene, level.flight), bortsett fra de skreddersydde
 * rommene (gen/craft-kit.js), og ikke mezzaninen (man går på galleriet rundt salen og kommer aldri ned i den).
 */
export const takesVignette = (level) => !level.mezzanine && !level.flight && (!level.scene || level.scene === 'craft');

/**
 * Plasserer en håndkomponert miniscene på nivået hvis det står i `VIGNETTE_PLAN` og har en fri flate langs ruten (findPatch).
 * Returnerer listen av plasserte gjenstander (eller `[]`).
 */
export function placeVignette(level, depth, start, exitRow) {
  const kind = VIGNETTE_PLAN[depth];
  const parts = kind && VIGNETTES[kind];
  if (!parts || !takesVignette(level)) return [];
  const reach = walkReach(level, start[0] + 0.5, start[1] + 0.5);
  const [minX, maxX] = [SEAM.S + 1, level.w - SEAM.S - 2];
  const midX = (start[0] + maxX) / 2;
  const midZ = (start[1] + (exitRow ?? level.h / 2)) / 2;
  const own = [...new Map(parts.map(([dx, dz]) => [`${dx},${dz}`, [dx, dz]])).values()];
  const center = findPatch(level, reach, midX, midZ, minX, maxX, own);
  if (!center) return [];
  const [cx, cz] = center;
  const placed = [];
  // En stor ting i midten (palmen er 2,4 m) tar rutene rundt seg: da står delen én rute lenger ut i samme retning.
  // Deler på samme rute som en før står oppå den (kruset på bordet): der den står, eller ingen steder – ikke på gulvet.
  const under = new Map(); // dx,dz → der den første delen der endte opp, eller null
  for (const [dx, dz, id, rot] of parts) {
    const key = `${dx},${dz}`;
    const base = under.get(key);
    if (base === null) continue;
    const spots = base ? [base] : dx || dz ? [[dx, dz], [dx + Math.sign(dx), dz + Math.sign(dz)]] : [[dx, dz]];
    let spot = null;
    for (const [ox, oz] of spots) {
      const o = { id, x: cx + ox, z: cz + oz, rot, vignette: kind };
      const next = [...level.objects, o];
      if (!reach[o.z * level.w + o.x] || !objectFits({ ...level, objects: next }, o, next)) continue;
      level.objects = next;
      placed.push(o);
      spot = [ox, oz];
      break;
    }
    if (!under.has(key)) under.set(key, spot);
  }
  if (placed.length) {
    const ci = cz * level.w + cx;
    if (canHaveLight(level.tiles[ci]) && level.lights[ci] !== LIGHT.ON) level.lights[ci] = LIGHT.ON;
    level.vignette = kind;
  }
  return placed;
}
