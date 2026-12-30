// Nivå 44 i Noclip, undergangen (brev 44: «Things stay where you put them, even if the rooms don't»): en flislagt fotgjengertunnel
// under en aveny i betongbyen, med gule fliser, en stengt kiosk og plakatrammer uten plakater. To trapper går opp til gata, men øverst
// står en låst port (stairgate): man ser skumringen, tårnene og de slukkede lyktene gjennom sprossene, og kommer ikke opp. Gata har
// hull over trappeløpene (flight.holes), og reposet øverst har vern mot gata på sidene. Tunnelen fortsetter under. Gatene ligger
// 4,2 m over tunnelgulvet (world/flight-city.js, ground), så veggene under bakken skjules av gata. Ren logikk.
import { LIGHT, TILE } from '../core/level.js';
import { FINISH } from '../core/finishes.js';
import { airLevel, room, opening, deck, flight, put, each } from './city-kit.js';

export const UNDERPASS = Object.freeze({
  W: 104, H: 48,
  FLOOR: 0, // dm: tunnelen og gangene (gen/city-levels.js)
  ROOF: 26, // dm: taket i tunnelen
  HALL: 40, // dm: taket i hallene i endene, der trappa fra gangen kommer ned (gangene ligger høyere enn tunnelen)
  STREET: 42, // dm: gata (toppen av trappene)
  WEST: [7, 18, 18, 30],
  TUNNEL: [18, 20, 85, 28], // innvendig 19–84 × 21–27
  EAST: [85, 18, 96, 30],
  NORTH: [50, 8, 54, 20], // trappa opp mot nord: løpet 51–53 × 13–19, reposet 9–12
  SOUTH: [32, 28, 36, 40], // trappa opp mot sør: løpet 33–35 × 29–35, reposet 36–39
  KIOSK: [60, 16, 66, 20],
  BAND: [21, 27],
});

const m = (dm) => dm / 10;

/**
 * En trapp opp til gata: vegger på sidene av løpet, løpet og reposet under åpen himmel. Reposet står i høyde med gata; uten vegger
 * på sidene får det vern (core/railings.js) mot lufta under gata, og ytterst står porten. dir 0: mot nord, 2: mot sør.
 * Returnerer { landing, run } (rutene).
 */
function stairs(level, [x0, z0, x1, z1], dir) {
  const { FLOOR, STREET, ROOF } = UNDERPASS;
  const [run, landing] = dir === 0 ? [[x0 + 1, z0 + 5, x1 - 1, z1 - 1], [x0 + 1, z0 + 1, x1 - 1, z0 + 4]] : [[x0 + 1, z0 + 1, x1 - 1, z0 + 7], [x0 + 1, z0 + 8, x1 - 1, z1 - 1]];
  each(level, [x0, dir === 0 ? run[1] : z0, x1, dir === 0 ? z1 : run[3]], (x, z, i) => { if (x === x0 || x === x1) [level.tiles[i], level.below[i]] = [TILE.WALL, 0]; });
  const top = flight(level, run, dir, FLOOR, STREET / 7);
  deck(level, landing, top);
  opening(level, [x0 + 1, dir === 0 ? z1 : z0, x1 - 1, dir === 0 ? z1 : z0], FLOOR, ROOF);
  return { landing, run };
}

/** Tårnene langs avenyen over tunnelen, på begge sider. */
function city(blocks) {
  const g = m(UNDERPASS.STREET) - 0.05;
  blocks.push([16, g, -34, 46, 84, -4, 0], [58, g, -36, 96, 100, -6, 0], [8, g, 50, 44, 72, 84, 0], [50, g, 52, 98, 96, 86, 0]);
  return [[0, -4, 104, 50]];
}

/** 44: undergangen under avenyen, i skumringen. */
export function underpassLevel(rand, name) {
  const { W, H, FLOOR, ROOF, HALL, STREET, WEST, TUNNEL, EAST, NORTH, SOUTH, KIOSK } = UNDERPASS;
  const level = airLevel('backrooms', [W, H], m(STREET), name); // de gule flisene (gen/noclip-plan.js); veggene mot lufta når opp til gata
  level.variant = 'dim';
  room(level, WEST, { floor: FLOOR, ceil: HALL, step: 4 });
  room(level, TUNNEL, { floor: FLOOR, ceil: ROOF, step: 4 });
  room(level, EAST, { floor: FLOOR, ceil: HALL, step: 4 });
  for (const x of [TUNNEL[0], TUNNEL[2]]) opening(level, [x, TUNNEL[1] + 1, x, TUNNEL[3] - 1], FLOOR, ROOF);
  each(level, TUNNEL, (x, z, i) => { level.finish[i] = FINISH.TILES; });
  room(level, KIOSK, { floor: FLOOR, ceil: ROOF, step: 0 });
  opening(level, [KIOSK[0] + 1, KIOSK[3], KIOSK[2] - 1, KIOSK[3]], FLOOR, ROOF);
  const flights = [stairs(level, NORTH, 0), stairs(level, SOUTH, 2)];
  // Et stykke av tunnelen er mørkt, og et par lys blafrer.
  each(level, [68, 21, 78, 27], (x, z, i) => { if (level.lights[i]) level.lights[i] = x < 72 ? LIGHT.FLICKER : LIGHT.NONE; });
  const blocks = [];
  const keep = city(blocks);
  furnish(level, flights);
  level.fog = 0.14;
  level.bright = 1.0;
  level.scene = 'city-underpass'; // håndbygd: stemningen og spesialrommene endrer det ikke (gen/zones.js)
  level.seamBand = UNDERPASS.BAND;
  // Hull i gata over trappeløpene, så man ser ned i trappa ovenfra (world/flight-city-mesh.js groundRects).
  const holes = flights.map(({ run: [x0, z0, x1, z1] }) => [x0, z0, x1 + 1, z1 + 1]);
  level.flight = { floor: m(FLOOR), roof: m(STREET), ground: m(STREET) - 0.05, halls: [WEST, EAST], blocks, keep, holes };
  level.spawn = { x: WEST[0] + 1.5, z: (UNDERPASS.BAND[0] + UNDERPASS.BAND[1]) / 2, a: -Math.PI / 2 };
  void rand;
  return level;
}

/** Kiosken med skodda nede, plakatrammene, skiltene over trappene, og porten, en lykt og en kjegle oppe på reposene. */
function furnish(level, flights) {
  const { TUNNEL: [, tz0, , tz1], KIOSK, WEST, EAST } = UNDERPASS;
  put(level, 'kiosk', (KIOSK[0] + KIOSK[2]) >> 1, KIOSK[1] + 1, 0);
  for (let x = 22; x < 84; x += 8) {
    if (Math.abs(x - 52) > 3 && Math.abs(x - 63) > 4 && level.tiles[tz0 * level.w + x] === TILE.WALL) put(level, 'adframe', x, tz0 + 1, 0);
    const sx = x + 4;
    if (sx < 84 && Math.abs(sx - 34) > 3 && level.tiles[tz1 * level.w + sx] === TILE.WALL) put(level, 'adframe', sx, tz1 - 1, 2);
  }
  put(level, 'subwaysign', 52, tz0 + 1, 0, { v: 2 });
  put(level, 'subwaysign', 34, tz1 - 1, 2, { v: 4 });
  for (const x of [30, 58, 80]) put(level, 'trashcan', x, tz1 - 1, 0);
  put(level, 'indoorbench', 44, tz0 + 1, 0);
  put(level, 'mopbucket', 74, tz1 - 1, 0);
  // Porten ytterst på reposet, med forsiden ned mot trappa; lykta og kjeglen innenfor.
  flights.forEach(({ landing: [lx0, lz0, lx1, lz1] }, k) => {
    const [outer, rot, dz, inner] = k === 0 ? [lz0, 0, -0.44, lz0 + 1] : [lz1, 2, 0.44, lz1 - 1];
    put(level, 'stairgate', (lx0 + lx1) >> 1, outer, rot, { off: [0, dz] });
    put(level, 'streetlamp', lx0, inner, 0);
    put(level, 'trafficcone', lx1, inner, 0);
  });
  for (const [hx0, hz0, , hz1] of [WEST, EAST]) {
    put(level, 'exitsign', hx0 + 4, hz0 + 1, 0);
    put(level, 'trashcan', hx0 + 1, hz1 - 1, 0);
  }
}
