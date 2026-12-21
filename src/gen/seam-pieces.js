// Overgangene med en scene i Noclip (gen/seam-kinds.js PIECE_AT og trappene): en heiskabin, plaststrimler inn til et kjølerom, en
// parkert T-banevogn, en svingdør, en kasse, en sikkerhetskontroll, en fotoautomat, et sceneteppe, en halvåpen rulleport, speil på
// begge sider, rulletrapper og trapperom med etasjeskilt som teller feil. Gangen ligger oppå seg selv i begge områdene (gen/zones.js),
// så begge bygger scenen likt: de samme rutene og gjenstandene, i gangens egne mål – u langs gangen (0–8 fra vest, skjøten ved 4),
// v på tvers (0–3 fra nord). Kolonne 0 er sperrens (noclip-gates.js) og 7 brevets (makeZone); scenene holder seg imellom.
// Det som beveger seg (moves, anim), styres av view3d/seam-pieces.js. Ren logikk.
import { TILE } from '../core/level.js';
import { floorAt } from '../core/heights.js';
import { FINISH } from '../core/finishes.js';
import { ESCALATOR, ESCALATOR_DOWN } from '../core/escalators.js';
import { LIFT, LIFT_STEPS } from './seam-kinds.js';

const S = 8; // gangens lengde (gen/zone-corridor.js SEAM.S)
const STEP = LIFT / LIFT_STEPS; // trinnhøyden i trappene
const BLUE = 4; // LED-fargen (core/leds.js): blå
const MIRRORS = [1.5, 2.5, 3.5, 4.5, 5.5];

/** Rutene: det som må stå før veisjekken i addSeams (vegger, lys, belegg, rulletrappens biter). Kalles av corridor() på begge sider. */
export function pieceTiles(level, x0, z, spec) {
  const at = (c, r) => (z + r) * level.w + x0 + c;
  const wall = (c, r) => {
    const i = at(c, r);
    level.tiles[i] = TILE.WALL;
    level.meta[i] = level.lights[i] = level.floors[i] = level.ceilings[i] = level.finish[i] = level.leds[i] = level.panels[i] = 0;
  };
  const cells = (c0, c1, fn) => { for (let c = c0; c <= c1; c++) for (let r = 0; r < spec.rows; r++) fn(at(c, r), c, r); };
  switch (spec.piece) {
    case 'lift': // bakveggen med døren ut ved c = 6, og et lysende tak i kabinen
      wall(6, 0);
      wall(6, 2);
      cells(4, 5, (i) => { level.panels[i] = 1; });
      break;
    case 'photobooth': // automaten er én rute dypere enn døråpningen
      wall(4, 0);
      wall(4, 2);
      break;
    case 'strips': // kaldt, blått lys på den andre siden
      for (let c = 4; c < S; c++) level.leds[(z - 1) * level.w + x0 + c] = level.leds[(z + spec.rows) * level.w + x0 + c] = BLUE;
      break;
    case 'train':
      cells(1, 6, (i) => { level.panels[i] = 1; });
      break;
    case 'security':
      cells(0, S - 1, (i) => { level.finish[i] = FINISH.TILES; });
      break;
    case 'stage':
      cells(4, S - 1, (i) => { level.finish[i] = FINISH.COURT; });
      break;
    case 'escalator': // trinnene går av seg selv videre: opp mot øst, eller ned mot øst (core/escalators.js)
      cells(0, S - 1, (i) => {
        if (level.tiles[i] === TILE.STAIRS) level.meta[i] |= ESCALATOR | ((level.meta[i] & 3) === 3 ? ESCALATOR_DOWN : 0);
      });
      break;
    default:
  }
}

/**
 * Gjenstandene i scenene, på begge sider av området (og rulleportens krypegang). Etter at gangene er lagt og hevet (zoneBase), før
 * brevet og sperren, som da ikke settes der scenen står. seams: { entry, exit } fra addSeams; inn, out: gangene (seamSpec).
 */
export function placePieces(level, depth, { entry, exit }, inn, out) {
  const add = [];
  if (inn.piece && entry !== null) add.push(...side(level, 0, entry, inn, depth - 1));
  if (out.piece) add.push(...side(level, level.w - S, exit, out, depth));
  if (add.length) level.objects = [...level.objects, ...add];
}

function side(level, x0, z, spec, t) {
  if (spec.piece === 'garage') for (let r = 0; r < spec.rows; r++) crawl(level, x0 + 3, z + r);
  const stairs = spec.piece === 'escalator' || spec.piece === 'stairwell';
  const base = stairs ? flightBase(level, x0, z, spec) : 0;
  return LAYOUTS[spec.piece](spec, t).map((item) => put(level, x0, z, t, item, base));
}

/** Rulleporten står halvt åpen: under den må man krype (core/crawl.js), som i krypegangene. Gulvhøyden står (zoneBase). */
function crawl(level, x, z) {
  const i = z * level.w + x;
  level.tiles[i] = TILE.CRAWL;
  level.meta[i] = level.lights[i] = level.ceilings[i] = level.panels[i] = 0;
}

/**
 * Hvor trappen begynner nederst (m) på denne siden: på siden med trinnene ut fra det laveste (STEP over bunnen), ellers står hele
 * gangen på toppen. Høydene i trappescenene (y) regnes fra bunnen, så de står likt i begge områdene.
 */
function flightBase(level, x0, z, spec) {
  const up = spec.lift > 0;
  const steps = up === x0 > 0; // trinnene ligger i gangen ut når trappen går opp, ellers i gangen inn (gen/zone-corridor.js stairs)
  const mid = z + 1;
  return steps ? floorAt(level, x0 + (up ? 0 : S - 1), mid) - STEP : floorAt(level, x0 + (up ? S - 1 : 0), mid) - LIFT;
}

/** Høyden over bunnen av trappen (m) der man står u m inn i gangen: up stiger fra u = 0 til 3, ellers synker den fra 5 til 8. */
export function flightAt(u, up) {
  return up ? STEP * Math.min(LIFT_STEPS, Math.max(0, u)) : STEP * Math.min(LIFT_STEPS, Math.max(0, S - u));
}

/** [id, u, v, rot, extra] → en gjenstand i nivået. extra.y: høyden over bunnen av trappen (i stedet for lift over gulvet). */
function put(level, x0, z, t, [id, u, v, rot, extra = {}], base) {
  const [cx, cz] = [Math.floor(u), Math.floor(v)];
  const { y, ...rest } = extra;
  const o = { id, x: x0 + cx, z: z + cz, rot, off: [u - cx - 0.5, v - cz - 0.5], seam: t, ...rest };
  if (y !== undefined) o.lift = Math.round((base + y - floorAt(level, o.x, o.z)) * 1000) / 1000;
  return o;
}

const move = (anim, more = {}) => ({ moves: true, anim, ...more });

/** Scenene: lister med [id, u, v, rot, extra] i gangens mål (se toppen). t: overgangen (nivå t → t + 1). */
export const LAYOUTS = {
  lift: (s, t) => [
    ['liftportal', 2.96, 1.5, 1, { v: t }], // stålrammen rundt døra, med etasjetallet over
    ['liftdoor', 3.97, 1.25, 3, move('door', { side: 0, dir: -1 })],
    ['liftdoor', 3.97, 1.75, 3, move('door', { side: 0, dir: 1 })],
    ['liftcab', 5, 1.5, 3],
    ['liftdoor', 6.03, 1.25, 1, move('door', { side: 1, dir: -1 })],
    ['liftdoor', 6.03, 1.75, 1, move('door', { side: 1, dir: 1 })],
    ['liftnum', 5.955, 1.5, 1, { lift: 2.12, v: t, ...move('num', { step: 0 }) }], // inne over døra ut: fra t …
    ['liftnum', 5.955, 1.5, 1, { lift: 2.12, v: 0, ...move('num', { step: 1 }) }], // … via ingenting …
    ['liftnum', 5.955, 1.5, 1, { lift: 2.12, v: t + 1, ...move('num', { step: 2 }) }], // … til t + 1
    ['liftportal', 7.04, 1.5, 3, { v: t + 1 }],
  ],
  strips: () => [
    ['stripbar', 3.5, 1.5, 1, { lift: 2.02 }],
    ...[1.1, 1.3, 1.5, 1.7, 1.9].map((v, k) => ['pvcstrip', 3.5, v, 1, { lift: 0.03, ...move('strip', { k }) }]),
    ['frostunit', 5.6, 0.28, 0, { lift: 1.98 }],
  ],
  train: () => [
    ['traincar', 3.95, 1.5, 3], // modellen er 6 m lang: fra sperrens kolonne til brevets
    // setene i modellen (usynlige sperrer, core/object-catalog-seam.js): 1,3 m benk på hver side av døra midt i vogna
    ['trainbench', 2.46, 0.37, 0], ['trainbench', 5.44, 0.37, 0], ['trainbench', 2.46, 2.63, 2], ['trainbench', 5.44, 2.63, 2],
    ['trainstreak', 1.7, 0.09, 0, { lift: 1.1, ...move('streak', { dir: 1 }) }],
    ['trainstreak', 5.3, 2.91, 2, { lift: 1.1, ...move('streak', { dir: -1 }) }],
  ],
  revolving: () => [
    ['revdrum', 4, 1.5, 0],
    ['revwings', 4, 1.5, 0, move('revolve')],
    ['revcore', 4, 1.5, 0], ['revcore', 4, 0.42, 0], ['revcore', 4, 2.58, 0], // navet og stolpene midt i buene (stenger)
    ['revpane', 4, 0.2, 1], ['revpane', 4, 2.8, 1], // glassveggen på hver side: inn må man gjennom døra
  ],
  checkout: () => [
    ['checkout', 3, 0.48, 0, { v: 3 }],
    ['candyrack', 3, 2.74, 2],
    ['basketstack', 1.3, 2.7, 0],
  ],
  security: () => [
    ['xraybelt', 2.8, 0.5, 0], // slutter før portalen
    ['traytable', 1.3, 2.66, 2],
    ['detector', 5.3, 1.5, 1],
    ['detlamp', 5.3, 1.5, 1, { lift: 2.26, v: 1, ...move('lamp') }],
    ['secscreen', 5.3, 0.47, 1], ['secscreen', 5.3, 2.53, 1], // glassveggene ved portalen: man går gjennom den
  ],
  photobooth: () => [
    ['boothfront', 2.97, 1.5, 1],
    ['boothcurtain', 3.06, 1.5, 1, { lift: 0.06, ...move('curtain', { at: 3.06 }) }],
    ['boothinside', 4, 1.5, 3],
    ['boothcurtain', 4.94, 1.5, 3, { lift: 0.06, ...move('curtain', { at: 4.94 }) }],
    ['boothback', 5.03, 1.5, 3],
  ],
  stage: () => [
    ['flyrail', 1.4, 0.18, 0], // bak scenen: tauene og sandsekkene
    ['ghostlight', 2.1, 2.45, 0], // den nakne pæra som står på i et tomt teater
    // 1 cm fra hverandre langs gangen: der de overlapper på midten, flimret to tepper i samme plan.
    ['stagecurtain', 3.875, 0.78, 3, move('stage', { dir: -1 })],
    ['stagecurtain', 3.885, 2.22, 3, move('stage', { dir: 1 })],
    ['proscenium', 4.07, 1.5, 3],
    ['stageboards', 5.725, 1.5, 0], // til 7,45: brevets rute (7) må være fri i midten (gen/letters.js)
    ['spotbeam', 6, 1.5, 0],
    ['micstand', 6.1, 1.05, 0],
    ['footlights', 7.75, 1.5, 3],
  ],
  garage: () => [
    ['rollshutter', 2.96, 1.5, 1, { v: 0 }],
    ['rollshutter', 4.04, 1.5, 3, { v: 1 }],
    ['wallguard', 4.6, 0.08, 0], ['wallguard', 4.6, 2.92, 2],
    ['oilstain', 5.6, 1.6, 0],
    ['nopark', 6, 0.02, 0, { lift: 1.25 }],
    ['trafficcone', 6.5, 2.55, 0],
  ],
  mirrors: () => MIRRORS.flatMap((u) => [
    ['tallmirror', u, 0.03, 0, { lift: 0.12, ...(u === 5.5 ? { noSelf: true } : {}) }], // det siste på nordveggen viser ikke deg
    ['tallmirror', u, 2.97, 2, { lift: 0.12 }],
  ]),
  escalator: (s) => {
    const up = s.lift > 0;
    const us = up ? [0.5, 1.5, 2.5] : [5.5, 6.5, 7.5];
    return us.flatMap((u, k) => [
      ['adframe', u, 0.03, 0, { y: flightAt(u, up) + 1.15, v: k }],
      ['adframe', u, 2.97, 2, { y: flightAt(u, up) + 1.15, v: k + 3 }],
    ]);
  },
  stairwell: (s) => {
    const up = s.lift > 0;
    const [first, then] = s.signs; // det man ser først (nederst når det går opp), og det man ser ved den andre enden
    return [
      // Kun sidevegg-skiltet ved foten av trappen (ikke skilt i løse luften foran døråpningen).
      up ? ['floorsign', 0.5, 0.03, 0, { y: 1.55, v: first }] : ['floorsign', 7.5, 2.97, 2, { y: 1.55, v: then }],
      ['stairrail', up ? 1.5 : 6.5, 0.06, 0, { y: 0.875, v: up ? 0 : 1 }],
      ['stairrail', up ? 1.5 : 6.5, 2.94, 2, { y: 0.875, v: up ? 1 : 0 }],
    ];
  },
};
