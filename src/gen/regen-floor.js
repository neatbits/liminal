// Ny etasje i et bygg i editoren (Generate/Random med «This floor», app/actions.js): etasjen man tegner i lages på nytt i sitt
// tema, og bindes til etasjen under og over med trapp eller stige som da bygget ble laget (connect i gen/mixed-floors.js). De
// gamle forbindelsene til etasjen forsvinner med den: trappen opp fra etasjen under blir gulv og stigen derfra tas bort. Det som
// binder etasjene under og over til resten av bygget (repos, stiger, hull, heisrepos), holdes fritt. Ren logikk.
import { LAYERS, TILE, cloneLevel } from '../core/level.js';
import { STAIR_THROUGH } from '../core/heights.js';
import { storeyCount, storeyLevel, spawnStorey } from '../core/storeys.js';
import { walkLevels, storeyEntry, linkCells } from '../core/stairwells.js';
import { isLadder } from '../core/ladders.js';
import { mulberry32 } from '../core/rng.js';
import { generateLevel } from './index.js';
import { connect, FLOOR_TRIES } from './mixed-floors.js';

const REGEN_SEED = 0x5e7f100d; // eget frø til plasseringen av trapper og stiger

/** Trapper opp og stiger i etasjen blir borte (de gikk til etasjen som byttes ut). */
function unlinkUp(level) {
  for (let i = 0; i < level.tiles.length; i++) {
    if (level.tiles[i] === TILE.STAIRS && level.meta[i] & STAIR_THROUGH) {
      level.tiles[i] = TILE.FLOOR;
      level.meta[i] = level.floors[i] = 0;
    } else if (isLadder(level, i)) level.meta[i] = 0;
  }
}

const cellOf = (level, p) => Math.floor(p.z) * level.w + Math.floor(p.x);

/** Lagene, sklier og (for etasjen selv) gjenstander, startpunkt og frø inn i etasjen i rommet – resten av etasjen beholdes. */
function commit(target, source, own) {
  for (const key of LAYERS) target[key] = source[key];
  target.slides = source.slides;
  if (!own) return;
  target.objects = source.objects;
  target.spawn = { ...source.spawn };
  target.seed = source.seed;
}

/**
 * Lager etasje k i rommet på nytt fra frøet. Returnerer frøet etasjen ble laget fra (et annet enn `seed` når den første ikke
 * kunne bindes), eller null når ingen kunne bindes til etasjene under og over (da er rommet urørt).
 */
export function regenerateStorey(room, k, seed) {
  const n = storeyCount(room);
  const old = storeyLevel(room, k);
  const rand = mulberry32(seed ^ REGEN_SEED);
  const { levels, wells } = walkLevels(room);
  const keep = linkCells(levels, wells);
  const below = k > 0 ? cloneLevel({ ...storeyLevel(room, k - 1), storeys: undefined }) : null;
  const above = k + 1 < n ? cloneLevel({ ...storeyLevel(room, k + 1), storeys: undefined }) : null;
  if (below) unlinkUp(below);
  // Sklier ned fra etasjen over landet i den gamle etasjen (core/slide-drops.js).
  if (above) above.slides = above.slides.filter((slide) => !slide.drop);
  // Der man kommer inn i etasjen under: startpunktet, eller reposet/stigen fra etasjen under den.
  const start = k - 1 === spawnStorey(room) ? storeyLevel(room, k - 1).spawn : null;
  const entry = below && (start ?? storeyEntry(levels, wells, k - 1) ?? below.spawn);
  for (let t = 0; t < FLOOR_TRIES; t++) {
    const s = t ? 1 + Math.floor(rand() * 1e9) : seed; // går det ikke å binde etasjen, prøves en annen
    const fresh = generateLevel({ theme: old.theme, w: room.w, h: room.h, seed: s, name: room.name });
    fresh.seed = s;
    const lower = below && cloneLevel(below);
    const upper = above && cloneLevel(above);
    let link = { from: cellOf(fresh, fresh.spawn), held: new Set(), blocked: new Set() };
    if (lower) {
      const holes = (levels[k - 1].holes ?? []).map((hole) => hole.i);
      const next = connect(lower, fresh, rand, { from: cellOf(lower, entry), held: new Set([...keep[k - 1], ...holes]), blocked: new Set(holes) });
      if (!next) continue;
      link = { from: next.arrival, held: next.held, blocked: next.blocked };
    }
    if (upper && !connect(fresh, upper, rand, { ...link, held: new Set([...link.held, ...keep[k + 1]]) })) continue;
    if (lower) commit(storeyLevel(room, k - 1), lower, false);
    if (upper) commit(storeyLevel(room, k + 1), upper, false);
    commit(old, fresh, true);
    return s;
  }
  return null;
}
