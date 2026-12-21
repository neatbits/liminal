// Gangene mellom områdene i Noclip (gen/zones.js): målene (SEAM), selve gangen ved kanten etter overgangens type
// (gen/seam-kinds.js), trappen, døråpningen, krypegangen og tunnelen inn til gulvet i området. Ren logikk.
import { TILE, LIGHT, DOOR_ARCH, getTile } from '../core/level.js';
import { DOOR, setDoor } from '../core/doors.js';
import { STAIR_RISE } from '../core/heights.js';
import { LIFT, LIFT_STEPS } from './seam-kinds.js';
import { pieceTiles } from './seam-pieces.js';

export const SEAM = {
  S: 8, // ruter: gangen ved kanten (begge områdene har den hele; skjøten er midt i)
  ROWS: 3, // gangens bredde i den vanlige overgangen (de andre: gen/seam-kinds.js)
  CEIL: 26, // dm: takhøyden i gangen, lik i alle temaer
  DOOR: 1, // ruter vest for skjøten: døråpningen der temaet skifter (corridor), så karmen er grensen mellom nivåene
  LAMPS: [2, 5], // lampene i gangen, regnet fra vestenden (østgangen speiler dem: w − S + x)
  MIN_W: 46, // områdene er lange nok til at det tar tid å gå gjennom dem
  MIN_H: 28,
  SCALE: 1.3,
};

/** Skjøtene i et område (egne koordinater): vest (inn) og øst (ut), x-verdien midt i gangen. */
export const seamWest = () => SEAM.S / 2;
export const seamEast = (level) => level.w - SEAM.S / 2;

export function clearCell(level, x, z, tile, ceil = SEAM.CEIL) {
  const i = z * level.w + x;
  level.tiles[i] = tile;
  level.meta[i] = level.lights[i] = level.floors[i] = level.finish[i] = level.decks[i] = level.corners[i] = level.leds[i] = level.panels[i] = 0;
  level.ceilings[i] = tile === TILE.FLOOR ? ceil : 0;
  level.depths[i] = 0;
}

/**
 * Gangen ved kanten i kolonnene [x0, x1], rad z … z + rows − 1, med massiv vegg rundt, etter overgangens type (gen/seam-kinds.js:
 * bredde, takhøyde, lys, en døråpning eller bue der skjøten er). dug: rutene som blir gang.
 */
export function corridor(level, x0, x1, z, dug, spec) {
  for (let x = x0; x <= x1; x++) {
    for (let r = 0; r < level.h; r++) {
      clearCell(level, x, r, r >= z && r < z + spec.rows ? TILE.FLOOR : TILE.WALL, spec.ceil);
      dug.add(r * level.w + x);
    }
  }
  // Trapp: opp i gangen ut (det neste nivået ligger høyere), ned i gangen inn (det forrige lå høyere).
  if ((spec.lift > 0 && x0 > 0) || (spec.lift < 0 && x0 === 0)) stairs(level, x0, z, spec, x0 > 0);
  const row = z + Math.floor((spec.rows - 1) / 2);
  for (const lx of spec.lamps) level.lights[row * level.w + (x0 === 0 ? lx : level.w - SEAM.S + lx)] = spec.flicker ? LIGHT.FLICKER : LIGHT.ON;
  if (spec.wade || spec.strip || spec.panel || spec.finish || spec.ceilProfile || spec.canal || spec.pillars || spec.chicane || spec.airlock) dress(level, x0, z, spec);
  // Hver gang har en døråpning (en bue, eller en dør man åpner, etter typen) rett vest for skjøten, i begge områdene, så den ligger på
  // samme sted. Østsiden av karmen er skjøten: der skifter temaet, så man ser det nye nivået gjennom en dør i stedet for et brått skille
  // midt i gangen. Klippingen ligger en centimeter øst for skjøten (view3d/zone-clip.js), så bare det vestre området tegner karmen
  // (ellers lå begge områdenes flater oppå hverandre og flimret). Ikke i krypegangen: den går tvers over skjøten.
  // Ikke i krypegangen (den går tvers over skjøten) eller der scenen står åpen over skjøten (open, gen/seam-pieces.js).
  if (!spec.crawl && !spec.open) doorway(level, seamDoorX(level, x0 === 0), z, spec);
  if (spec.piece) pieceTiles(level, x0, z, spec); // heiskabinen, fotoautomaten, rulletrappen …
}

/**
 * Det særegne ved gangtypen (gen/seam-kinds.js), likt i begge områdene: vann (wade/canal), LED-striper på nord- og evt. sørvegg
 * (strip/ledSouth), lyspanel (panel), gulv-/veggbelegg (finish), trinnvis takhøyde (ceilProfile), søylepar (pillars),
 * blindhjørne (chicane) eller ekstra slusedør ved c = 1 (airlock). Kolonne 6 holdes åpen/tørr så brevet (gen/letters.js) alltid får plass.
 */
function dress(level, x0, z, spec) {
  const door = seamDoorX(level, x0 === 0);
  const mid = z + Math.floor((spec.rows - 1) / 2);
  for (let c = 0; c < SEAM.S; c++) {
    const x = x0 + c;
    if (spec.strip) {
      level.leds[(z - 1) * level.w + x] = spec.led ?? 8;
      if (spec.ledSouth) level.leds[(z + spec.rows) * level.w + x] = spec.ledSouth;
    }
    if (x === door) continue;
    for (let r = z; r < z + spec.rows; r++) {
      const i = r * level.w + x;
      if (spec.ceilProfile && level.tiles[i] === TILE.FLOOR) level.ceilings[i] = spec.ceilProfile[c];
      if (spec.finish) level.finish[i] = spec.finish;
      if (spec.wade && x < door) {
        level.tiles[i] = TILE.WATER;
        level.depths[i] = spec.wade;
      }
      if (spec.canal && c <= 5 && r !== mid) {
        level.tiles[i] = TILE.WATER;
        level.depths[i] = spec.canal;
      }
      if (spec.pillars && (c === 1 || c === 5) && r !== mid) {
        clearCell(level, x, r, TILE.PILLAR, spec.ceil);
        continue;
      }
      if (spec.chicane && ((c === 2 && r === z) || (c === 5 && r === z + spec.rows - 1))) {
        clearCell(level, x, r, TILE.WALL, spec.ceil);
        continue;
      }
      if (spec.panel && !(spec.airlock && c === 1)) level.panels[i] = spec.panelType ?? 1;
    }
    if (spec.airlock && c === 1) doorway(level, x, z, { ...spec, door: false, arch: false });
  }
}

/**
 * Gangene i et område som har gulvet sitt lavere enn gangene (mezzaninen, gen/mezzanine.js): alt som ikke er vegg i de ytterste
 * SEAM.S kolonnene i hver ende løftes til base m, med taket like høyt over. Kan kalles flere ganger (det som alt er løftet, står).
 */
export function raiseSeams(level, base) {
  const dm = Math.round(base * 10);
  for (let z = 0; z < level.h; z++) {
    for (let x = 0; x < level.w; x++) {
      if (x >= SEAM.S && x < level.w - SEAM.S) continue;
      const i = z * level.w + x;
      if (level.tiles[i] === TILE.WALL || level.floors[i] >= dm) continue;
      level.floors[i] += dm;
      if (level.ceilings[i]) level.ceilings[i] += dm;
    }
  }
}

/** Kolonnen med døråpningen i gangen inn (west) eller ut (corridor). */
export const seamDoorX = (level, west) => (west ? seamWest() : seamEast(level)) - SEAM.DOOR;

/**
 * Trappen i gangen på den nederste siden av skjøten: LIFT_STEPS trinn à STAIR_RISE på den siden av skjøten området selv
 * tegner, og resten av gangen på toppen (LIFT). up: gangen ut, trappen går opp mot øst i vestenden; ellers gangen inn, ned mot
 * øst i østenden – så ruten rett øst for skjøten er flat, og lappen kan henge der. Taket følger toppen, som i et trapperom.
 */
function stairs(level, x0, z, spec, up) {
  const top = Math.round(LIFT * 10);
  const step = Math.round(STAIR_RISE * 10);
  for (let c = 0; c < SEAM.S; c++) {
    const k = up ? c : c - (SEAM.S - LIFT_STEPS); // trinn nr. k (0 … LIFT_STEPS − 1), ellers toppen
    for (let r = 0; r < spec.rows; r++) {
      const i = (z + r) * level.w + x0 + c;
      level.ceilings[i] = top + spec.ceil;
      if (k < 0 || k >= LIFT_STEPS) { level.floors[i] = top; continue; }
      level.tiles[i] = TILE.STAIRS;
      level.meta[i] = up ? 1 : 3; // STAIR_DIRS: opp mot øst, eller opp mot vest (ned mot øst)
      level.floors[i] = up ? (k + 1) * step : top - k * step;
    }
  }
}

/**
 * Krypegangen over skjøten (gangtypen crawl): fire ruter i den midterste raden blir krypegang (TILE.CRAWL, core/crawl.js), og radene
 * på hver side vegg – i begge områdene, så den ligger på samme sted (x = 1–4 i området etter skjøten, w − 7 … w − 4 i det før).
 * Etter sjekken av at man kommer gjennom til fots (addSeams): her må man krype.
 */
export function crawlSeam(level, x0, z) {
  const start = x0 === 0 ? 1 : level.w - SEAM.S + 1;
  for (let x = start; x < start + 4; x++) {
    clearCell(level, x, z, TILE.WALL);
    clearCell(level, x, z + 2, TILE.WALL);
    clearCell(level, x, z + 1, TILE.CRAWL);
  }
}

/**
 * Døråpningen i midtre rad av gangen (vegg i de andre): uten dørblad, en bue (arch) eller en lukket dør (door). Gulvhøyden blir
 * (toppen av trappen, gen/zones.js stairs).
 */
function doorway(level, x, z, spec) {
  const mid = z + Math.floor((spec.rows - 1) / 2);
  const i = mid * level.w + x;
  const floor = level.floors[i];
  for (let r = 0; r < spec.rows; r++) if (z + r !== mid) clearCell(level, x, z + r, TILE.WALL);
  level.tiles[i] = TILE.DOOR;
  level.meta[i] = spec.arch ? DOOR_ARCH : 0;
  level.lights[i] = level.ceilings[i] = 0;
  level.floors[i] = floor;
  // Alle overganger mellom nivåene i Noclip er åpne (ingen lukkede dørblad i skjøtene).
  if (spec.piece) (level.noFrame ??= new Set()).add(i);
}

/** Fra gangen og innover til gulvet i området (graver like bredt som gangen til den treffer gulv). */
export function tunnel(level, x, z, step, dug, spec) {
  for (; x > 0 && x < level.w - 1; x += step) {
    const open = Array.from({ length: spec.rows }, (_, r) => r).some((r) => getTile(level, x, z + r) === TILE.FLOOR);
    for (let r = 0; r < spec.rows; r++) {
      if (getTile(level, x, z + r) !== TILE.FLOOR) clearCell(level, x, z + r, TILE.FLOOR, spec.ceil);
      dug.add((z + r) * level.w + x);
    }
    if (open) return;
  }
}
