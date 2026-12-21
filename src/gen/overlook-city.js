// Betongbyen under broen i Noclip 79 (gen/overlook-scenes-city.js): avtrappede betongblokker som reiser seg fra
// gatene langt nede og forbi gangbroen, men aldri helt opp i taket (hevede gulv, ikke vegger), med fasader (towerface) og
// oppbygg på takene (rooftop, world/props-city.js); gangbroer i luften mellom blokkene (dekker, core/heights.js) og en
// utsiktsplattform med trapper opp fra broen. Blokkene er utsikt: de står nede (level.below), og takene får ikke vern
// (level.openEdges, core/railings.js). Ren logikk.
import { TILE, LIGHT } from '../core/level.js';
import { safeAdd, facing } from './overlook-kit.js';

/** Sidene til en blokk: bokstav → retningen ut. */
const SIDES = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };

/** Fortauskanten rundt blokkene (dm over gaten): fasadene står på den, også der gaten er oversvømt. */
export const KERB = 2;

/**
 * Byggeren for byen i et utsiktsnivå. Alle tall i ruter og desimeter.
 * @param opts.lit andelen tente vinduer (prosent), opts.seed fast variasjon i fasadene
 */
export function concreteCity(level, { lit = 20, seed = 1 } = {}) {
  const { w } = level;
  const roofs = new Set(); // rutene i blokkene: ingen vern langs kantene
  const ok = (x, z) => x >= 1 && z >= 1 && x < level.w - 1 && z < level.h - 1 && level.below[z * w + x];
  const raise = (x0, z0, x1, z1, dm) => {
    for (let z = z0; z <= z1; z++) {
      for (let x = x0; x <= x1; x++) {
        if (!ok(x, z)) continue;
        const i = z * w + x;
        level.tiles[i] = TILE.FLOOR;
        level.floors[i] = dm;
        level.depths[i] = 0;
        roofs.add(i);
      }
    }
  };

  /** En fasade langs siden `side` av rektangelet, stående i ruten utenfor midten. */
  const facade = (r, side, top, extra) => {
    const [dx, dz] = SIDES[side];
    const L = dx ? r.z1 - r.z0 + 1 : r.x1 - r.x0 + 1;
    const x = dx ? (dx > 0 ? r.x1 + 1 : r.x0 - 1) : (r.x0 + r.x1) >> 1;
    const z = dz ? (dz > 0 ? r.z1 + 1 : r.z0 - 1) : (r.z0 + r.z1) >> 1;
    const base = level.floors[z * w + x];
    if (L % 2 === 0 || level.tiles[z * w + x] !== TILE.FLOOR || top - base < 30) return false;
    const face = { L, H: top - base, seed: (seed * 131 + x * 17 + z * 31) % 9973, lit, ...extra };
    return safeAdd(level, { id: 'towerface', x, z, rot: facing(dx, dz), face });
  };

  return {
    /**
     * En blokk: x0..x1 × z0..z1 (oddetall ruter på hver led, så fasaden står midt på), taket i `top`. upper: { inset, top } – en
     * smalere og høyere del oppå (avtrapping). faces: sidene som får fasade ('NESW'); core: siden med trappetårnet midt på, og
     * door: høyden (dm over gaten) der en gangbro går inn i det. roof: oppbygg på taket [[dx, dz, type], …] fra hjørnet.
     */
    tower({ x0, z0, x1, z1, top, upper = null, style = 0, faces = 'NESW', core = null, door = 0, roof = [], kerb = true }) {
      if (kerb) {
        for (let z = z0 - 1; z <= z1 + 1; z++) {
          for (let x = x0 - 1; x <= x1 + 1; x++) {
            const i = z * w + x;
            if (!ok(x, z) || (level.tiles[i] !== TILE.FLOOR && level.tiles[i] !== TILE.WATER) || level.floors[i] > KERB) continue;
            level.tiles[i] = TILE.FLOOR;
            level.floors[i] = KERB;
            level.depths[i] = 0;
          }
        }
      }
      raise(x0, z0, x1, z1, top);
      const inner = upper && { x0: x0 + upper.inset, z0: z0 + upper.inset, x1: x1 - upper.inset, z1: z1 - upper.inset };
      if (inner) raise(inner.x0, inner.z0, inner.x1, inner.z1, upper.top);
      for (const side of faces) {
        const mine = core === side ? { core: ((side === 'N' || side === 'S' ? x1 - x0 : z1 - z0) >> 1), door } : {};
        // Kolonnene telles fra venstre sett utenfra: midten er den samme uansett, siden lengden er et oddetall.
        facade({ x0, z0, x1, z1 }, side, top, { style, ...mine });
        if (inner) facade(inner, side, upper.top, { style: (style + 1) % 3, ground: false });
      }
      const r = inner ?? { x0, z0 };
      // Oppbygget får ikke nå opp i taket i salen (flatene flimret mot himlingen): masten (7,2 m), vanntanken (4,5 m) og
      // maskinrommet (4,2 m) står bare der de får plass, ellers blir det den lave takluka (1,7 m, v = 3).
      const room = (level.height ?? 0) - (inner ? upper.top : top) / 10;
      for (const [dx, dz, kind] of roof) {
        const tall = [4.5, 4.8, 7.5];
        const v = tall[kind % 3] <= room ? kind % 3 : tall[0] <= room ? 0 : 3;
        safeAdd(level, { id: 'rooftop', x: r.x0 + dx, z: r.z0 + dz, rot: (dx + dz) & 3, v });
      }
      return this;
    },

    /**
     * Fasader på ytterveggen i nord eller sør (side 'N' | 'S'), i gaten langs den: [[x0, x1, top, style], …] (oddetall ruter
     * brede). Bak blokkene og i smugene ser hallveggen ut som flere hus, som fortsetter inn i tåken.
     */
    backdrop(side, rows) {
      // Veggraden som rektangel: fasaden står i gaten på innsiden av den, vendt inn i salen.
      const wall = side === 'N' ? 0 : level.h - 1;
      for (const [x0, x1, top, style] of rows) facade({ x0, x1, z0: wall, z1: wall }, side === 'N' ? 'S' : 'N', top, { style, back: 13 }); // skjøvet inntil veggen: 3 cm + halve dybden (core/object-pose.js)
      return this;
    },

    /** En gangbro i luften (dekke i høyden dm) over gater og broer, x0..x1 × z0..z1; bare over gulvruter. */
    skybridge(x0, z0, x1, z1, dm) {
      for (let z = z0; z <= z1; z++) {
        for (let x = x0; x <= x1; x++) {
          const i = z * w + x;
          if (level.tiles[i] === TILE.FLOOR && level.floors[i] < dm - 25) level.decks[i] = dm;
        }
      }
      return this;
    },

    /** Kantene langs takene får ikke vern (de er utsikt, ikke steder man går). Kalles til slutt. */
    finish() {
      const open = [];
      for (const i of roofs) {
        const [x, z] = [i % w, Math.floor(i / w)];
        for (const [dx, dz] of Object.values(SIDES)) {
          if (level.floors[(z + dz) * w + x + dx] < level.floors[i]) open.push(`${x},${z},${dx},${dz}`);
        }
      }
      level.openEdges = [...(level.openEdges ?? []), ...open];
      return this;
    },
  };
}

/** Gangflate i høyden dm (en plattform man kan gå på), med lys i ruter med avstand `lamp`. */
export function platform(level, x0, z0, x1, z1, dm, lamp = 4) {
  const { w } = level;
  for (let z = z0; z <= z1; z++) {
    for (let x = x0; x <= x1; x++) {
      const i = z * w + x;
      level.tiles[i] = TILE.FLOOR;
      level.floors[i] = dm;
      level.depths[i] = 0;
      level.decks[i] = 0;
      level.below[i] = 0;
      level.lights[i] = lamp && (x - x0) % lamp === 1 && (z - z0) % lamp === 1 ? LIGHT.ON : 0;
    }
  }
}

/**
 * En bred trapp x0..x1 × z0..z1 som går opp i retningen dir (0 N, 1 Ø, 2 S, 3 V; core/heights.js STAIR_DIRS) fra høyden
 * from til to (dm): like høye trinn per rute. Foten møter gulvet i from, toppen gulvet i to.
 */
export function stairs(level, x0, z0, x1, z1, dir, from, to) {
  const { w } = level;
  const along = dir === 1 || dir === 3;
  const n = along ? x1 - x0 + 1 : z1 - z0 + 1;
  for (let z = z0; z <= z1; z++) {
    for (let x = x0; x <= x1; x++) {
      const k = along ? (dir === 1 ? x - x0 : x1 - x) : dir === 2 ? z - z0 : z1 - z; // 0 ved foten
      const i = z * w + x;
      level.tiles[i] = TILE.STAIRS;
      level.meta[i] = dir;
      level.floors[i] = Math.round(from + ((to - from) * (k + 1)) / n);
      level.depths[i] = 0;
      level.decks[i] = 0;
      level.below[i] = 0;
      level.lights[i] = 0;
    }
  }
}
