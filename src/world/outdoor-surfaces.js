// Flatene i utendørs temaer (core/terrain.js), brukt av world/surfaces.js: ingen tak under åpen himmel, jevnt terreng i stedet
// for flate gulvruter med trinn, usynlig yttervegg (landskapet fortsetter, world/sky-dome.js), og husvegger som går fra bakken
// til takfoten utvendig (core/houses.js) med tapet, tregulv og tak inne. Ren logikk.
import { TILE, getTile } from '../core/level.js';
import { outdoorMask, houses, houseMap, ghostWalls } from '../core/houses.js';
import { terrainCorner } from '../core/terrain.js';
import { FINISH } from '../core/zones.js';
import { terrainCell } from './terrain-floor.js';
import { SIDES } from './caps.js';
import { GROUND_Y } from './outdoor-ground.js';

/** Konteksten for ett bygg av flatene, eller null for temaer med tak. */
export function outdoorSurfaces(level) {
  const mask = outdoorMask(level);
  if (!mask) return null;
  const list = houses(level, mask);
  const owner = houseMap(level, list);
  const ghost = ghostWalls(level, mask);
  const at = (x, z) => z * level.w + x;
  const house = (x, z) => list[owner[at(x, z)] - 1] ?? null;
  const corner = (x, z, fallback) => terrainCorner(level, x, z) ?? fallback;
  return {
    /** Rute under åpen himmel. */
    open: (i) => mask[i] === 1,
    /** Ytterveggen (og kanten utenfor gjerdet i Noclip): ingen flater mot den. */
    border: (x, z) => x < 0 || z < 0 || x >= level.w || z >= level.h || ghost[at(x, z)] === 1,
    /** Terreng mot terreng: ingen loddrett kant mellom dem, bakken går jevnt over. */
    smooth: (cx, cz, nx, nz) => mask[at(cx, cz)] && getTile(level, cx, cz) === TILE.FLOOR && getTile(level, nx, nz) === TILE.FLOOR,
    /**
     * Veggen sett fra en rute utendørs: ned til det laveste av terrenget i hjørnene (så bakken aldri slipper under veggen) og
     * opp til takfoten om veggen hører til et hus.
     */
    wallSpans(spans, wx, wz, L, R, fy) {
      if (!spans.length) return spans;
      // Litt under hjørnene: den glatte bakken (core/terrain.js terrainAt) kan svinge et par centimeter under dem langs veggen.
      const low = Math.min(corner(L[0], L[1], fy), corner(R[0], R[1], fy)) - 0.05;
      const top = house(wx, wz)?.eave;
      return spans.map((sp, k) => ({
        ...sp,
        lo: k === 0 ? Math.min(sp.lo, low) : sp.lo,
        hi: k === spans.length - 1 && top !== undefined ? top : sp.hi,
      }));
    },
    /**
     * Fra en usynlig kantvegg mot en husvegg (skuret rundt gangen i Noclip står i kanten): kledningen utvendig, fra bakken utenfor
     * kartet (world/outdoor-ground.js) til takfoten.
     */
    ghostFaces(mesh, cx, cz) {
      if (!ghost[at(cx, cz)]) return;
      for (const s of SIDES) {
        const [nx, nz] = [cx + s.dx, cz + s.dz];
        if (getTile(level, nx, nz) !== TILE.WALL || ghost[at(nx, nz)] || !house(nx, nz)) continue;
        const L = [cx + s.L[0], cz + s.L[1]];
        const R = [cx + s.R[0], cz + s.R[1]];
        const u = L[0] * s.ux + L[1] * s.uz;
        mesh.wall(L[0], L[1], R[0], R[1], s.n, u, u + 1, GROUND_Y - 0.03, house(nx, nz).eave, [1, 1], { bottom: false, top: false });
      }
    },
    /** Fra en rute utendørs mot en lavere åpning (døra i et hus): veggen over den går opp til takfoten. Ellers ingen. */
    headerTop: (nx, nz) => (getTile(level, nx, nz) === TILE.DOOR ? house(nx, nz)?.eave ?? null : null),
    /** Gulvet i en terrengrute: gress og grussti med skrå kanter (world/terrain-floor.js). */
    terrainFloor(meshes, cx, cz, closes, k) {
      const terrain = (x, z) => x >= 0 && z >= 0 && x < level.w && z < level.h && mask[at(x, z)] === 1 && getTile(level, x, z) === TILE.FLOOR && !level.decks[at(x, z)];
      const path = (x, z) => (x >= 0 && z >= 0 && x < level.w && z < level.h && level.finish[at(x, z)] === FINISH.TILES) || getTile(level, x, z) === TILE.DOOR;
      terrainCell(level, cx, cz, meshes, { terrain, path, closes, k });
    },
  };
}
