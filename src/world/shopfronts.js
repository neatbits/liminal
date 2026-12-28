// Glass display windows, fascia and signs on both storeys. Collision uses the wall cells.
import { TILE, getTile } from '../core/level.js';
import { ceilingAt } from '../core/heights.js';
import { SHOP_PROFILES, SIGN_ROWS, shopfronts, isShopfront, shopfrontNormal } from '../core/shopfronts.js';
import { shopInteriorMap } from '../core/shop-interiors.js';
import { openSpans } from './decks.js';
import { MeshData, faceQuad, orientedBox } from './mesher.js';

export function buildShopfronts(level, field, surfaces = null) {
  const out = Object.fromEntries(['shopGlass', 'shopFrame', 'shopSigns', 'shopFascia', 'shopFloor', 'shopCeiling', 'shopReveal'].map(k => [k, new MeshData(field)]));
  const shops = surfaces ? shopInteriorMap(level) : null;
  for (const s of shopfronts(level)) {
    // Stengt butikkfront (ingen åpen dør eller gang i fasaden): får en låst glassdør med dørhåndtak på nest siste felt.
    let hasOpening = false;
    for (let x = s.x0; x <= s.x1; x++) if (getTile(level, x, s.z) !== TILE.WALL) hasOpening = true;
    const lockedDoorX = !hasOpening && s.x1 - s.x0 >= 2 ? (s.x1 - s.x0 >= 4 ? s.x0 + 1 : s.x1 - 1) : -1;
    for (let x = s.x0; x <= s.x1; x++) {
      const z = s.z, fz = z + 0.5 + s.n * 0.455;
      const wall = getTile(level, x, z) === TILE.WALL;
      const door = getTile(level, x, z) === TILE.DOOR;
      const style = shops ? shops[(z - s.n) * level.w + x] - 1 : -1;
      const floorMesh = (style >= 0 && surfaces[`shopFloor_${style}`]) || out.shopFloor;
      const wallMesh = (style >= 0 && surfaces[`shopWall_${style}`]) || out.shopReveal;
      const ceilingMesh = (style >= 0 && surfaces[`shopCeiling_${style}`]) || out.shopCeiling;
      const spans = openSpans(level, x, z - s.n);
      const box = (mesh, x0, x1, z0, z1, y0, y1) => orientedBox(mesh, [x0, z0], [1, 0], x1 - x0, [0, 1], 0, z1 - z0, y0, y1);
      for (const [storey, sp] of spans.entries()) {
        // A glazed wall opens the whole depth of its cell. Close the exposed sides
        // against solid piers, including slab thickness, before building the window.
        for (const dx of [-1, 1]) {
          const adjacent = getTile(level, x + dx, z);
          const glazed = adjacent === TILE.WALL && isShopfront(level, x + dx, z) && shopfrontNormal(level, x + dx, z);
          const entrance = wall && adjacent === TILE.FLOOR;
          if (!entrance && (adjacent !== TILE.WALL && adjacent !== TILE.DOOR || glazed)) continue;
          const edge = x + (dx > 0 ? 1 : 0);
          const face = entrance ? edge - dx * .04 : edge;
          const start = dx > 0 ? z : z + 1, end = dx > 0 ? z + 1 : z;
          const lo = Math.max(storey ? spans[storey - 1].hi : sp.lo,
            adjacent === TILE.DOOR ? ceilingAt(level, x + dx, z) : -Infinity);
          wallMesh.wall(face, start, face, end, [-dx, 0, 0], start, end,
            lo, sp.hi, [1, 1], { bottom: false, top: false }, sp.base);
          // The recess end is a panel, visible from both sides of the projecting bay.
          // Give its backing real thickness and separately baked inward/outward light.
          // Mot en åpen inngang: 15 mm ut i inngangen, godt klar av sideflatene på fasaden og rammen (ellers flimret de).
          const back = entrance ? edge + dx * 0.015 : edge + dx * .04;
          out.shopReveal.wall(back, end, back, start, [dx, 0, 0], end, start,
            lo, sp.hi, [1, 1], { bottom: false, top: false }, sp.base);
        }
        const head = Math.min(sp.lo + 2.65, sp.hi - 0.3);
        const topBar = head - 0.065;
        if (head < sp.lo + 0.5) continue;
        // Over en dør i fasaden går fasaden helt ned til døra (world/surfaces.js bygger ingen vegg der, ellers lå de i samme plan og
        // flimret), litt over taket i døråpningen så de ikke flimrer der heller.
        // Sidene bygges ikke der: avslutningen mot vinduene ved siden av (shopReveal over) ligger i samme plan og vender samme vei.
        if (door) {
          const lintel = storey ? head : Math.min(head, ceilingAt(level, x, z) + 0.01);
          for (const fz of [z, z + 1]) faceQuad(out.shopFascia, [[x, lintel, fz], [x + 1, lintel, fz], [x + 1, sp.hi, fz], [x, sp.hi, fz]], [0, 0, fz === z ? -1 : 1]);
          faceQuad(out.shopFascia, [[x, lintel, z], [x + 1, lintel, z], [x + 1, lintel, z + 1], [x, lintel, z + 1]], [0, -1, 0]);
        } else box(out.shopFascia, x, x + 1, z, z + 1, head, sp.hi);
        // Overliggeren ligger under fasaden (topBar..head) og bare der åpningen ikke dekkes av dørfeltets fasade.
        // Mot en glassvegg stopper den ved shopReveal-panelet så endene ikke stikker gjennom og flimrer.
        if (!door || storey) {
          const glazedSide = (dx) => !wall && getTile(level, x + dx, z) === TILE.WALL && isShopfront(level, x + dx, z);
          const pad = door ? 0.041 : 0.016;
          const x0 = x + (glazedSide(-1) ? pad : 0);
          const x1 = x + 1 - (glazedSide(1) ? pad : 0);
          box(out.shopFrame, x0, x1, fz - 0.038, fz + 0.038, topBar, head);
        }
        // Ordinary door cells have no deck. Bridge the upper threshold explicitly;
        // ground-level door geometry and open floor entrances keep their own floor.
        if (wall || door && storey) {
          // Floor/soffit continues underneath the glazing using the shop's own interior finish.
          const uv = [[x, z], [x + 1, z], [x + 1, z + 1], [x, z + 1]];
          faceQuad(floorMesh, [[x, sp.lo, z], [x + 1, sp.lo, z], [x + 1, sp.lo, z + 1], [x, sp.lo, z + 1]], [0, 1, 0], uv);
          faceQuad(ceilingMesh, [[x, sp.hi, z], [x + 1, sp.hi, z], [x + 1, sp.hi, z + 1], [x, sp.hi, z + 1]], [0, -1, 0], uv);
          if (door) {
            const underside = spans[storey - 1].hi;
            faceQuad(ceilingMesh, [[x, underside, z], [x + 1, underside, z], [x + 1, underside, z + 1], [x, underside, z + 1]], [0, -1, 0], uv);
          }
        }
        if (!wall) continue;
        // Stolpene står mellom bunnlista og overliggeren (gikk de inn i listene, lå side- og forsidene i samme plan og flimret).
        box(out.shopFrame, x, x + 1, fz - 0.038, fz + 0.038, sp.lo, sp.lo + 0.1);
        box(out.shopFrame, x, x + 0.035, fz - 0.038, fz + 0.038, sp.lo + 0.1, topBar);
        box(out.shopFrame, x + 0.965, x + 1, fz - 0.038, fz + 0.038, sp.lo + 0.1, topBar);
        // Horisontal tverrpost (transom) øverst på butikkvinduet, som deler glasset i hovedrute og overlys.
        const transom = head - 0.55;
        if (transom > sp.lo + 1.5) {
          box(out.shopFrame, x + 0.035, x + 0.965, fz - 0.034, fz + 0.034, transom - 0.028, transom + 0.028);
        }
        // Låst glassdør med innvendig dørramme og vertikalt håndtak på stengte butikkfronter.
        if (x === lockedDoorX && transom > sp.lo + 1.5) {
          const [d0, d1] = [sp.lo + 0.105, transom - 0.032];
          box(out.shopFrame, x + 0.045, x + 0.105, fz - 0.032, fz + 0.032, d0, d1);
          box(out.shopFrame, x + 0.895, x + 0.955, fz - 0.032, fz + 0.032, d0, d1);
          box(out.shopFrame, x + 0.105, x + 0.895, fz - 0.032, fz + 0.032, d0, d0 + 0.065);
          box(out.shopFrame, x + 0.105, x + 0.895, fz - 0.032, fz + 0.032, d1 - 0.055, d1);
          // Vertikalt dørhåndtak på korridorsiden med to fester.
          const hz = fz + s.n * 0.065;
          const hx = x + 0.145;
          box(out.shopFrame, hx - 0.012, hx + 0.012, hz - 0.012, hz + 0.012, sp.lo + 0.86, sp.lo + 1.38);
          const [bz0, bz1] = s.n > 0 ? [fz + 0.032, hz - 0.012] : [hz + 0.012, fz - 0.032];
          box(out.shopFrame, hx - 0.01, hx + 0.01, bz0, bz1, sp.lo + 0.90, sp.lo + 0.925);
          box(out.shopFrame, hx - 0.01, hx + 0.01, bz0, bz1, sp.lo + 1.315, sp.lo + 1.34);
        }
        faceQuad(out.shopGlass, [[x + 0.035, sp.lo + 0.1, fz], [x + 0.965, sp.lo + 0.1, fz], [x + 0.965, topBar, fz], [x + 0.035, topBar, fz]], [0, 0, s.n], [[0, 0], [1, 0], [1, 1], [0, 1]]);
      }
    }
    const mid = (s.x0 + s.x1 + 1) / 2;
    const x = Math.floor(mid), z = s.z, width = Math.min(5, s.x1 - s.x0 + 0.5);
    for (const [storey, sp] of openSpans(level, x, z - s.n).entries()) {
      const head = Math.min(sp.lo + 2.65, sp.hi - 0.3);
      if (head < sp.lo + 0.5) continue;
      const low = head + 0.08, high = Math.min(sp.hi - 0.06, low + 0.55);
      const row = s.style + Math.min(storey, 1) * SHOP_PROFILES.length;
      const at = (a, y) => [mid + a * s.n, y, z + 0.5 + s.n * 0.505];
      faceQuad(out.shopSigns, [at(-width / 2, low), at(width / 2, low), at(width / 2, high), at(-width / 2, high)], [0, 0, s.n],
        [[0, 1 - (row + 1) / SIGN_ROWS], [1, 1 - (row + 1) / SIGN_ROWS], [1, 1 - row / SIGN_ROWS], [0, 1 - row / SIGN_ROWS]]);
    }
  }
  return out;
}
