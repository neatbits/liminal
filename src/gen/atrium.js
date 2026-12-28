// Glassgården (et sjeldent nivå, gen/rare-levels.js; temaet `atrium` i core/themes-rare-more.js): en innendørs hage under
// glasskuppelen (core/mall-roof.js, som i kjøpesenteret). Rundt gården går en balkong (dekke) med glassrekkverk på søyler, med
// rulletrapper opp i vest og ned i øst; midt i gården er en fontene (core/fountain-jets.js), og hevede plantebed i stein med gress,
// trær og palmer, og benker rundt fontenen. Ingen er her. Dørene ut står i endeveggene. Ren logikk.
import { createLevel, TILE, LIGHT } from '../core/level.js';
import { autoLights, rectIndices } from '../core/ops.js';
import { fillZone, FINISH } from '../core/zones.js';
import { placeEscalator } from '../core/escalators.js';
import { DOOR } from '../core/doors.js';
import { yawFromDir } from '../core/spawn.js';
import { objectFits } from '../core/objects.js';
import { getTheme } from '../core/themes.js';
import { fillInterior, fillRect } from './util.js';
import { exitCandidate } from './exits.js';
import { scaled } from './sizes.js';

export const ATRIUM_THEME = 'atrium';
export const ATRIUM_DECK = 4.6; // m: balkongen
const GALLERY = 4; // ruter: balkongens bredde
const POOL = 4; // ruter: fontenen
const ESCALATOR = 8; // ruter: rulletrappen (opp til ATRIUM_DECK)
// Plantebedene: høyde (m; under GUARD_DROP i core/railings.js, så kanten ikke får rekkverk – en kant man kan sitte på), lengde og
// åpningen imellom (ruter).
export const BED = { H: 0.4, LONG: 6, GAP: 3 };
// Hvor dypt potten senkes (m): til kanten er under gresset. Det som er under bedets bunn, er inne i det hevede gulvet og synes ikke.
const SINK = { pottedtree: 0.72, palmplant: 0.4, leafyplant: 0.38, slimplant: 0.34 };

/** Gården, med startpunkt i vest. scale: gen/sizes.js. margin: ruter i hver ende uten balkong (gangene i Noclip). */
export function atriumLevel(rand, name, scale = 1, { margin = 0 } = {}) {
  const w = scaled(48 + Math.floor(rand() * 2) * 8, scale, 40) + 2 * margin;
  const h = scaled(34 + Math.floor(rand() * 2) * 4, scale, 30);
  const level = createLevel({ theme: ATRIUM_THEME, w, h, name });
  fillInterior(level);
  level.sky = 'day'; // dagslyset gjennom kuppelen (world/lighting.js)
  const yard = { x0: 1 + margin + GALLERY, z0: 1 + GALLERY, x1: w - 2 - margin - GALLERY, z1: h - 2 - GALLERY };
  // Balkongen rundt gården, båret av søyler langs langsidene (ikke i endene, der rulletrappene kommer opp).
  fillZone(level, 'deck', rectIndices(level, { x0: 1 + margin, z0: 1, x1: w - 2 - margin, z1: h - 2 }), ATRIUM_DECK);
  for (const i of rectIndices(level, yard)) level.decks[i] = 0;
  for (let x = yard.x0; x <= yard.x1; x += 6) for (const z of [yard.z0 - 1, yard.z1 + 1]) fillRect(level, x, z, x, z, TILE.PILLAR);
  // Rulletrappene midt i gården, opp fra øst mot balkongen i vest og ned i øst (som i kjøpesenteret, gen/mall.js).
  const mid = Math.floor((yard.z0 + yard.z1) / 2) - 1;
  placeEscalator(level, [yard.x0 + ESCALATOR - 1, mid], [yard.x0, mid], 2);
  placeEscalator(level, [yard.x1 - ESCALATOR + 1, mid], [yard.x1, mid], 2, true);
  // Fontenen midt i gården.
  const [cx, cz] = [Math.floor((yard.x0 + yard.x1) / 2), Math.floor((yard.z0 + yard.z1) / 2)];
  const pool = { x0: cx - POOL / 2 + 1, z0: cz - POOL / 2 + 1, x1: cx + POOL / 2, z1: cz + POOL / 2 };
  fillRect(level, pool.x0, pool.z0, pool.x1, pool.z1, TILE.WATER);
  fillZone(level, 'depth', rectIndices(level, pool), 0.4);
  autoLights(level, { spacing: getTheme(ATRIUM_THEME).lightSpacing, rand, broken: 0.03 });
  for (let i = 0; i < level.tiles.length; i++) if (level.tiles[i] === TILE.PILLAR || level.tiles[i] === TILE.WATER) level.lights[i] = LIGHT.NONE;
  garden(level, rand, yard, pool);
  level.spawn = { x: 2.5 + margin, z: yard.z0 + 2.5, a: yawFromDir(1, 0) }; // under balkongen, utenfor radene med rulletrapper
  // Dørene ut: i endeveggene, under balkongen.
  for (const [x, z] of [[w - 1, Math.floor(h / 2)], [w - 1, 3], [0, h - 4], [w - 1, h - 4]]) {
    if (!exitCandidate(level, x, z)) continue;
    const i = z * w + x;
    level.tiles[i] = TILE.DOOR;
    level.lights[i] = LIGHT.NONE;
    level.meta[i] = DOOR.CLOSED;
  }
  return level;
}

/**
 * Hagen: hevede plantebed i stein med gress på toppen (FINISH.LAWN; kanten er veggens stein, temaets wall2). Langbed langs hver
 * langside av gården (BED.LONG ruter, med åpninger imellom), med trær og grønt, og et lite bed med en palme på hvert hjørne av
 * fontenen. Plantene står i bedet med potten senket ned i jorda (lift: det synes bare stammen og løvet). Benker vender mot fontenen.
 */
function garden(level, rand, yard, pool) {
  for (const z of [yard.z0 + 1, yard.z1 - 2]) {
    for (let x = yard.x0 + 1; x + BED.LONG - 1 <= yard.x1 - 1; x += BED.LONG + BED.GAP) {
      if (!bed(level, { x0: x, z0: z, x1: x + BED.LONG - 1, z1: z + 1 })) continue;
      for (let k = 1; k < BED.LONG; k += 3) plant(level, rand() < 0.8 ? 'pottedtree' : 'palmplant', x + k, z + (k % 2));
      plant(level, rand() < 0.5 ? 'leafyplant' : 'slimplant', x + 2, z + 1 - ((x + 2) % 2));
    }
  }
  for (const [x, z] of [[pool.x0 - 3, pool.z0 - 3], [pool.x1 + 2, pool.z0 - 3], [pool.x0 - 3, pool.z1 + 2], [pool.x1 + 2, pool.z1 + 2]]) {
    if (bed(level, { x0: x, z0: z, x1: x + 1, z1: z + 1 })) plant(level, 'palmplant', x, z);
  }
  const mx = Math.floor((pool.x0 + pool.x1) / 2);
  put(level, { id: 'mallbench', x: mx, z: pool.z0 - 3, rot: 0 }); // nord for fontenen, vendt mot den
  put(level, { id: 'mallbench', x: mx, z: pool.z1 + 3, rot: 2 });
  // Ønskemynter ved benkene rundt fontenen (view3d/ball-carry.js).
  for (const [x, z] of [[mx - 1, pool.z0 - 2], [mx + 1, pool.z0 - 2], [mx - 1, pool.z1 + 2], [mx + 1, pool.z1 + 2]]) {
    put(level, { id: 'coin', x, z, rot: 0 });
  }
}

/** Et plantebed over rektangelet r, om alle rutene er vanlig gulv i gården (ikke under balkongen). */
function bed(level, r) {
  const cells = rectIndices(level, r);
  if (cells.some((i) => level.tiles[i] !== TILE.FLOOR || level.decks[i] || level.floors[i])) return false;
  for (const i of cells) {
    level.floors[i] = Math.round(BED.H * 10);
    level.finish[i] = FINISH.LAWN;
  }
  return true;
}

/** En plante i bedet: potten senket ned i jorda (SINK per modell), så bare stammen og løvet stikker opp av gresset. */
function plant(level, id, x, z) {
  return put(level, { id, x, z, rot: (x * 7 + z * 3) % 4, lift: -SINK[id] });
}

/** Setter gjenstanden der den passer (ellers står den ikke). */
function put(level, o) {
  if (level.tiles[o.z * level.w + o.x] !== TILE.FLOOR) return false;
  const next = [...level.objects, o];
  if (!objectFits({ ...level, objects: next }, o, next)) return false;
  level.objects = next;
  return true;
}
