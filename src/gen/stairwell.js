// Trapperommet (et sjeldent nivå, gen/rare-levels.js; temaet `stairwell` i core/themes-rare.js): et smalt trapperom med fem
// etasjer (core/storeys.js) rundt en kjerne av betong. Trappene går i sikksakk: opp langs nordsiden i partallsetasjene, langs
// sørsiden i oddetallsetasjene (en trapp kan ikke ligge rett over den under, core/stairwells.js). Bare dørene nederst fører ut;
// resten er låst (`sealed` på etasjene over). Går man opp fra etasje 2, kommer man inn i etasje 1 i stedet for 3 (`wrap`,
// view3d/storeys.js): etasje 1 og 3 er bygget helt likt (begge har en partallsetasje over og under – derfor den femte, som aldri
// vises), og bare naboetasjene tegnes, så man går oppover for alltid – og ned igjen er det bare to trapper. Ren logikk.
import { createLevel, TILE, LIGHT } from '../core/level.js';
import { STAIR_THROUGH } from '../core/heights.js';
import { DOOR } from '../core/doors.js';
import { yawFromDir } from '../core/spawn.js';
import { fillInterior, fillRect } from './util.js';

export const STAIRWELL_THEME = 'stairwell';
export const STAIRWELL_STOREYS = 5;
const [W, H] = [11, 9];
const EAST = 1; // STAIR_DIRS
const WEST = 3;
/** Løpene: [første rad (to baner), rutene nedenfra, retning, reposet (x)]. Partall: nordsiden mot øst, oddetall: sørsiden mot vest. */
const RUNS = [
  { row: 1, xs: [3, 4, 5, 6, 7, 8], d: EAST, landing: 9 },
  { row: 6, xs: [7, 6, 5, 4, 3, 2], d: WEST, landing: 1 },
];
const LAMPS = [[1, 4], [9, 4], [1, 1], [9, 7]];
const DOORS = [[0, 4], [W - 1, 4]];

/** Trapperommet: rommet er etasje 0, room.storeys etasjene over. */
export function stairwellLevel(rand, name) {
  // Lampene (hvilken som blinker) trekkes én gang for partalls- og én for oddetallsetasjene: like etasjer må være helt like.
  const lamps = [0, 1].map(() => LAMPS.map(() => (rand() < 0.15 ? LIGHT.FLICKER : LIGHT.ON)));
  const storeys = Array.from({ length: STAIRWELL_STOREYS }, (_, k) => storey(name, lamps[k % 2]));
  storeys.forEach((lower, k) => flight(lower, storeys[k + 1] ?? null, RUNS[k % 2]));
  const room = storeys[0];
  room.storeys = storeys.slice(1);
  for (const s of room.storeys) s.sealed = true; // dørene ut finnes bare nederst (view3d/walkmode.js)
  room.wrap = { top: 3, to: 1 }; // opp fra etasje 2 kommer man inn i etasje 1 (som er lik 3); 3 og 4 går man aldri inn i
  room.spawn = { x: 1.5, z: 6.5, a: yawFromDir(0, -1) };
  return room;
}

/** Én etasje: gangen rundt kjernen, lysene (states: LIGHT for hver i LAMPS) og to dører i ytterveggen. */
function storey(name, states) {
  const level = createLevel({ theme: STAIRWELL_THEME, w: W, h: H, name });
  fillInterior(level);
  fillRect(level, 3, 3, 7, 5, TILE.WALL); // kjernen
  LAMPS.forEach(([x, z], k) => (level.lights[z * W + x] = states[k]));
  for (const [x, z] of DOORS) {
    const i = z * W + x;
    level.tiles[i] = TILE.DOOR;
    level.meta[i] = DOOR.CLOSED;
  }
  return level;
}

/** Løpet opp fra `lower` (to baner), som gen/mixed-floors.js: trapp merket THROUGH, og sjakten (vegg) i etasjen over. */
function flight(lower, upper, { row, xs, d, landing }) {
  for (const z of [row, row + 1]) {
    xs.forEach((x, j) => {
      const i = z * W + x;
      lower.tiles[i] = TILE.STAIRS;
      lower.floors[i] = (j + 1) * 6; // vanlig stigning i skissen; 3D regner høyden ut (core/stairwells.js)
      lower.meta[i] = d | STAIR_THROUGH;
      lower.lights[i] = LIGHT.NONE;
      if (!upper) return;
      upper.tiles[i] = TILE.WALL; // sjakten
      for (const key of ['lights', 'meta', 'floors', 'panels', 'leds', 'corners']) upper[key][i] = 0;
    });
    lower.lights[z * W + landing] = LIGHT.NONE;
    if (upper) upper.lights[z * W + landing] = LIGHT.NONE;
  }
}
