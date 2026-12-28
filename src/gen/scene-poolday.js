// Nivå 55 i Noclip (gen/craft-levels-b.js): en rolig korridor langs glassveggen rett utenfor
// svømmehallen i Pool Day (gen/pool-day.js). Man kan ikke gå inn i hallen – bare gå forbi,
// se de gule endene, den hvite sklien, båndet, peiskroken og snøfjellene utenfor gjennom glasset,
// før veien går videre inn i Noclip. Ren logikk.
import { createLevel, TILE, LIGHT } from '../core/level.js';
import { fillZone } from '../core/zones.js';
import { placeStairs } from '../core/stairs.js';
import { addSlide } from '../core/slides.js';
import { paintWindows } from '../core/windows.js';
import { yawFromDir } from '../core/spawn.js';
import { POOL_DAY } from './pool-day.js';
import { fit, put } from './scene-kit.js';

const OX = 9; // forskyvning mot øst så vest-marginen (8 ruter) har plass til skjøtegangen
const HALL_Z1 = 24;
const GLASS_Z = 25;
const CORR_Z0 = 26;
const CORR_Z1 = 29;

const rect = (x0, z0, x1, z1) => {
  const out = [];
  for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) out.push([x, z]);
  return out;
};
const idx = (level, cs) => cs.map(([x, z]) => z * level.w + x);

/** Nivå 55: visningsgalleri med glassvegg rett inn i Pool Day-svømmehallen. */
export function poolDayOverlookLevel(rand, name, { margin = 8 } = {}) {
  const W = OX + POOL_DAY.W + margin;
  const H = CORR_Z1 + 3;
  const level = createLevel({ name, theme: 'poolday', w: W, h: H, height: POOL_DAY.HEIGHT });
  level.tiles.fill(TILE.WALL);
  level.scene = 'craft';
  level.fog = 0.26;
  level.bright = 1.2;
  level.hang = 4.2;
  level.waves = 1;
  level.sky = 'day';
  level.view = 'alpine';

  const hx0 = OX + 1;
  const hx1 = OX + POOL_DAY.W - 2;
  // Svømmehallen (Pool Day) på nordsiden av glassveggen.
  for (const [x, z] of rect(hx0, 1, hx1, HALL_Z1)) level.tiles[z * W + x] = TILE.FLOOR;
  const lower = { x0: OX + POOL_DAY.LOWER.x0, z0: POOL_DAY.LOWER.z0, x1: OX + POOL_DAY.LOWER.x1, z1: POOL_DAY.LOWER.z1 };
  const lowerCells = rect(lower.x0, lower.z0, lower.x1, lower.z1);
  for (const [x, z] of lowerCells) level.tiles[z * W + x] = TILE.WATER;
  fillZone(level, 'depth', idx(level, lowerCells), POOL_DAY.LOWER.depth);

  const terrace = { x0: OX + POOL_DAY.TERRACE.x0, z0: POOL_DAY.TERRACE.z0, x1: OX + POOL_DAY.TERRACE.x1, z1: POOL_DAY.TERRACE.z1 };
  fillZone(level, 'floor', idx(level, rect(terrace.x0, terrace.z0, terrace.x1, terrace.z1)), POOL_DAY.TERRACE.floor);
  const basin = { x0: OX + POOL_DAY.BASIN.x0, z0: POOL_DAY.BASIN.z0, x1: OX + POOL_DAY.BASIN.x1, z1: POOL_DAY.BASIN.z1 };
  const notch = [OX + POOL_DAY.NOTCH[0], POOL_DAY.NOTCH[1]];
  fillZone(level, 'floor', idx(level, [...rect(basin.x0, basin.z0, basin.x1, basin.z1), notch]), POOL_DAY.BASIN.floor);
  placeStairs(level, [OX + POOL_DAY.STAIRS.from[0], POOL_DAY.STAIRS.from[1]], [OX + POOL_DAY.STAIRS.to[0], POOL_DAY.STAIRS.to[1]], POOL_DAY.STAIRS.width);

  // Store panoramavinduer mot snøfjellene i nord og øst, akkurat som i Pool Day.
  const north = Array.from({ length: hx1 - hx0 + 1 }, (_, k) => [hx0 + k, 0]);
  const east = Array.from({ length: terrace.z1 }, (_, k) => [hx1 + 1, k + 1]);
  paintWindows(level, [...north, ...east], true);
  for (let z = 4; z <= HALL_Z1 - 1; z += 4) for (let x = hx0 + 1; x <= hx1 - 1; x += 4) level.lights[z * W + x] = LIGHT.ON;

  const slidePts = POOL_DAY.SLIDE.map(([x, z]) => [OX + x, z]);
  addSlide(level, slidePts, 'open', 'white');
  level.slides = level.slides.map((s) => ({ ...s, inlet: true }));
  level.openEdges = [`${terrace.x0},${Math.floor(POOL_DAY.BELT.z)},-1,0`];

  // Glassveggen langs hele sørkanten av hallen (takhøyde 2,1 m slutter helt tett over glasset).
  for (let x = hx0 + 1; x <= hx1; x++) {
    const i = GLASS_Z * W + x;
    level.tiles[i] = TILE.FLOOR;
    level.ceilings[i] = 21;
  }
  for (let x = hx0 + 2; x + 1 <= hx1; x += 3) put(level, 'glasswall', x, GLASS_Z, 0);

  // Visningskorridoren i sør der spilleren går fra vest mot øst og ser rett inn i Pool Day.
  const cx0 = margin;
  const cx1 = W - margin - 1;
  for (const [x, z] of rect(cx0, CORR_Z0, cx1, CORR_Z1)) {
    const i = z * W + x;
    level.tiles[i] = TILE.FLOOR;
    level.ceilings[i] = 32;
    if (z === CORR_Z0 + 2 && (x - cx0) % 5 === 2) level.lights[i] = LIGHT.ON;
  }
  for (const x of [cx0 + 8, cx0 + 19, cx0 + 30]) fit(level, 'indoorbench', x, CORR_Z1, 2);

  // Merk hallen som visningsområde (utilgjengelig bak glasset) så footShare bare teller korridoren.
  level.below = new Uint8Array(W * H);
  for (const [x, z] of rect(hx0, 1, hx1, HALL_Z1)) level.below[z * W + x] = 1;

  furnishHall(level, hx0, hx1);
  level.soundSpots = [
    { kind: 'poolwater', x: (lower.x0 + lower.x1 + 1) / 2, y: 0.2, z: (lower.z0 + lower.z1 + 1) / 2, level: 0.55 },
    { kind: 'belt', x: OX + 18, y: 1, z: POOL_DAY.BELT.z, level: 0.35 },
  ];
  level.seamBand = [CORR_Z0, CORR_Z1];
  level.spawn = { x: cx0 + 1.5, z: CORR_Z0 + 1.5, a: yawFromDir(1, 0) };
  return level;
}

/** Møblerer Pool Day-hallen bak glasset: ender som dupper i vannet, båndet, kontrollbordet, solsenger og peiskroken. */
function furnishHall(level, hx0, hx1) {
  const add = (id, x, z, rot, more = {}) => put(level, id, OX + x, z, rot, more);
  for (const x of [4, 6, 9, 11]) add('deckchair', x, 17, 2);
  for (const z of [11, 14]) add('deckchair', 17, z, 1);
  for (const x of [25, 28]) add('deckchair', x, 13, 2);
  for (const [id, x, z] of [['pottedpalm', 2, 17], ['pottedpalm', 14, 18], ['pottedpalm', 33, 13], ['palmplant', 19, 2], ['palmplant', 33, 2]]) {
    add(id, x, z, 0);
  }
  add('controldesk', 16, 16, 0);
  add('swimladder', 7, 16, 2);
  add('swimladder', 16, 6, 1);
  add('duckbelt', 19, 12, 0);
  // Gule badeender som dupper stille i det varme bassenget.
  const ducks = [[5, 6], [8, 5], [11, 7], [6, 10], [10, 11], [13, 10], [12, 13], [7, 13], [9, 9], [14, 7], [5, 14]];
  ducks.forEach(([x, z], k) => add('duck', x, z, k & 3, { vista: { kind: 'bob', phase: k * 0.9 } }));
  // Vegglamper og peiskroken langs vestveggen, godt synlig fra korridoren.
  for (const z of [5, 9, 13, 19, 23]) put(level, 'sconce', hx0, z, 3);
  add('fireplace', 1, 22, 3, { fire: true });
  add('fireglow', 1, 22, 3);
  add('logbasket', 1, 20, 3);
  add('rug', 3, 22, 0);
  add('tubchair', 3, 21, 1);
  add('tubchair', 3, 23, 1, { yaw: -0.4 });
  add('sidetable', 2, 24, 2);
  add('tablelamplit', 2, 24, 2);
  put(level, 'yucca', hx1, 22, 1);
}
