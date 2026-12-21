// Det mikroflyet kan treffe i flyturen (gen/flight.js, world/microlight.js): salene (vegger og søyler opp til taket, gulvet, brystningen
// langs søylegangen og taket over), balkongene, gjenstandene der (lyktene, benkene) og byen under (world/flight-city.js). Lufta har ikke
// noe gulv (core/sky-cells.js): der er det byen som er under. Gangene i endene er massive. Ren logikk.
import { TILE, getTile } from '../core/level.js';
import { OBJECTS } from '../core/objects.js';
import { poser } from '../core/object-pose.js';
import { skyCell, voidCell, skyBorder } from '../core/sky-cells.js';
import { cityLayout, cityIndex, cityHit, cityTop } from './flight-city.js';

const SEAM_X = 8; // ruter: gangene i endene (gen/zones.js SEAM.S)
const PARAPET = 1.1; // m: brystningen langs søylegangen
const SLAB = 0.5; // m: taket over salene

/** Gjenstandene etter rute: Map(rute → [[x0, y0, z0, x1, y1, z1]]). */
function objectGrid(level) {
  const pose = poser(level);
  const grid = new Map();
  for (const o of level.objects) {
    const def = OBJECTS[o.id];
    if (!def || def.shell || def.mount === 'wall') continue;
    const p = pose(o);
    const b = [p.x - p.w / 2, p.y, p.z - p.d / 2, p.x + p.w / 2, p.y + p.h, p.z + p.d / 2];
    for (let z = Math.floor(b[2]); z <= Math.floor(b[5]); z++) {
      for (let x = Math.floor(b[0]); x <= Math.floor(b[3]); x++) {
        const k = z * level.w + x;
        if (!grid.has(k)) grid.set(k, []);
        grid.get(k).push(b);
      }
    }
  }
  return grid;
}

const PAD = 0.3; // m: så langt fra vegger og tak holder kameraet seg (nærplanet skal ikke skjære inn i dem)
const PROBES = [[0, 0, 0], [PAD, 0, 0], [-PAD, 0, 0], [0, PAD, 0], [0, -PAD, 0], [0, 0, PAD], [0, 0, -PAD]];

/**
 * Tredjepersonskameraet: hvor langt (m, høyst `max`) fra punktet `from` langs retningen `dir` (enhetsvektor) kameraet kan stå før det
 * havner i en vegg, et tak, et gulv eller et tårn – med `PAD` klaring rundt. 0 om det ikke er plass i det hele tatt.
 */
export function cameraReach(space, from, dir, max, step = 0.15) {
  const free = (d) => PROBES.every(([ox, oy, oz]) => !space.solid(from[0] + dir[0] * d + ox, from[1] + dir[1] * d + oy, from[2] + dir[2] * d + oz));
  let ok = 0;
  for (let d = step; d < max + step; d += step) {
    const at = Math.min(d, max);
    if (!free(at)) return ok;
    ok = at;
  }
  return ok;
}

/** { ground(x, z, y) → { y, water, pad (et gulv i nivået man kan lande på) }, solid(x, y, z) → bool, city } for flyturen i nivået. */
export function flightSpace(level) {
  const f = level.flight;
  const city = cityIndex(cityLayout(f, [level.w, level.h]));
  const objects = objectGrid(level);
  const onMap = (cx, cz) => cx >= 0 && cz >= 0 && cx < level.w && cz < level.h;
  // Gangene i endene: massive der salene er (gen/flight.js lar dem munne rett inn i salene), men bare innenfor kartet; ellers er det luft.
  const [west, east] = f.halls;
  const corridor = (cx, cz) =>
    (cx >= 0 && cx < SEAM_X && cz >= west[1] && cz <= west[3]) ||
    (cx >= level.w - SEAM_X && cx < level.w && cz >= east[1] && cz <= east[3]);
  // En vegg står opp til det høyeste taket ved siden av (salene: ROOF; tårnrommet på taket: lavere).
  const wallTop = (cx, cz) => {
    let top = 0;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const [nx, nz] = [cx + dx, cz + dz];
      if (!onMap(nx, nz)) continue;
      const j = nz * level.w + nx;
      if (!skyCell(level, j) && getTile(level, nx, nz) !== TILE.WALL) top = Math.max(top, level.ceilings[j] / 10);
    }
    return top || f.roof;
  };
  const rim = (cx, cz) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => voidCell(level, (cz + dz) * level.w + cx + dx));
  return {
    city,
    ground(x, z, y) {
      const [cx, cz] = [Math.floor(x), Math.floor(z)];
      if (onMap(cx, cz) && !corridor(cx, cz) && !skyBorder(level, cx, cz, SEAM_X)) {
        const i = cz * level.w + cx;
        if (getTile(level, cx, cz) === TILE.FLOOR && !voidCell(level, i) && y >= f.floor - 0.3) return { y: f.floor, water: false, pad: true };
      }
      for (const [x0, z0, x1, z1, top] of city.pads ?? []) { // et tak med en malt ring: man kan lande der (men ikke gå ut)
        if (x > x0 && x < x1 && z > z0 && z < z1 && y >= top - 0.3) return { y: top, water: false, pad: true, roof: true };
      }
      return { y: cityTop(city, x, z, y), water: false, pad: false }; // byen: tak og gater man ikke kan lande på
    },
    solid(x, y, z) {
      if (cityHit(city, x, y, z)) return true;
      const [cx, cz] = [Math.floor(x), Math.floor(z)];
      if (!onMap(cx, cz)) return false;
      if (corridor(cx, cz)) return y > -1 && y < f.roof + SLAB;
      if (skyBorder(level, cx, cz, SEAM_X)) return false;
      const i = cz * level.w + cx;
      if (voidCell(level, i)) return false;
      const t = getTile(level, cx, cz);
      if (t === TILE.WALL || t === TILE.PILLAR) return y > -0.5 && y < wallTop(cx, cz) + SLAB;
      if (y < f.floor && y > -0.5) return true; // gulvet (og platen under balkongen)
      const ceil = level.ceilings[i] / 10;
      if (!skyCell(level, i) && (y > ceil - 0.05 && y < ceil + SLAB)) return true; // taket i salen eller tårnrommet
      if (!skyCell(level, i) && rim(cx, cz) && y < f.floor + PARAPET) return true; // brystningen mot lufta
      for (const b of objects.get(i) ?? []) if (x > b[0] && x < b[3] && y > b[1] && y < b[4] && z > b[2] && z < b[5]) return true;
      return false;
    },
  };
}
