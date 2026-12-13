// Stemningen på Noclip-nivåene (gen/zones.js makeZone, etter at nivået er laget):
// – bassenglys under vann (level.poolGlow): 26, 47, 52, 63, 68.
// – fjellutsikt i vinduene (level.view = 'alpine'): 16, 40, 85 og 91.
// – 78 unike nivåsignaturer (SIGNATURES): lysfarge, dis, belysning, himmel, dempet taklys, speilvann og nivå-mutasjoner
//   (gen/noclip-mutations.js) slik at nesten hvert eneste nivå gjennom de fire aktene har sitt eget visuelle preg. Ren logikk.
import { TILE, LIGHT, getTile } from '../core/level.js';
import { footprintCells } from '../core/object-pose.js';
import { applyMutations } from './noclip-mutations.js';

export const AMBIENCE = Object.freeze({
  NIGHT_POOL: 52,
  POOL_GLOW: '#22b8ae',
  POOL_GLOWS: { 26: '#34bfa0', 47: '#2b95d6', 52: '#22b8ae', 63: '#5a6dff', 68: '#22d4c8' },
  MOUNTAIN_VIEWS: [16, 40, 85, 91],
  // [nivå]: { tint?, fog?, bright?, sky?, dimLights?, flooded? }
  SIGNATURES: {
    // Akt 1 (1–25): hverdagsbygg – fra skarpt morgenlys til kveld og tidlig dis.
    2: { fog: 0.9, bright: 1.04 },
    3: { fog: 0.85, bright: 1.06, tint: 'cold' },
    4: { fog: 1.25, tint: 'cold' },
    5: { fog: 0.92, bright: 1.05, tint: 'warm' },
    6: { fog: 1.08, bright: 0.96 },
    7: { tint: 'cold', fog: 1.12 },
    8: { tint: 'warm', fog: 0.95 },
    9: { fog: 0.88, bright: 0.96 },
    10: { fog: 1.08, tint: 'cold' },
    11: { fog: 1.15, bright: 1.02 },
    12: { fog: 1.15 },
    13: { fog: 1.22, tint: 'green', bright: 0.94 },
    14: { fog: 0.92, tint: 'warm', sky: 'golden' },
    15: { fog: 1.3, dimLights: 0.45 },
    16: { fog: 1.05, tint: 'warm' },
    17: { fog: 1.32, tint: 'cold' },
    18: { fog: 1.18, bright: 1.05 },
    19: { tint: 'warm', fog: 1.02, sky: 'golden' },
    20: { fog: 1.18, bright: 0.92 },
    21: { fog: 1.12, tint: 'warm', dimLights: 0.25 },
    22: { tint: 'warm', fog: 1.55, flooded: true },
    23: { fog: 1.08, tint: 'warm', bright: 0.96 },
    24: { fog: 1.1, sky: 'overcast' },
    25: { tint: 'warm', fog: 1.1, sky: 'golden' },
    // Akt 2 (26–50): dypere arkitektur, mørkere kontraster og uventede rom.
    26: { fog: 1.28, dimLights: 0.35 },
    27: { fog: 1.1, tint: 'warm' },
    28: { fog: 0.78, bright: 0.94 },
    29: { fog: 1.05, tint: 'cold' },
    30: { fog: 1.25, tint: 'green', dimLights: 0.3 },
    31: { tint: 'cold', fog: 1.3, dimLights: 0.5 },
    32: { tint: 'warm', fog: 1.22, dimLights: 0.35 },
    33: { tint: 'green', fog: 1.4, dimLights: 0.4 },
    34: { tint: 'warm', fog: 1.18 },
    35: { tint: 'cold', fog: 1.35, dimLights: 0.35 },
    36: { fog: 1.65, sky: 'overcast' },
    37: { fog: 1.45, tint: 'cold', sky: 'overcast' },
    38: { fog: 1.2, tint: 'cold', bright: 0.95 },
    39: { fog: 1.38, tint: 'cold', flooded: true },
    40: { fog: 1.18, tint: 'green', sky: 'overcast' },
    41: { fog: 1.08, tint: 'cold', bright: 1.04 },
    42: { tint: 'warm', fog: 1.15 },
    43: { fog: 1.2, tint: 'cold', dimLights: 0.3 },
    44: { fog: 1.35, dimLights: 0.5 },
    45: { tint: 'warm', fog: 1.25, dimLights: 0.4 },
    46: { fog: 1.22, bright: 0.9 },
    47: { tint: 'cold', fog: 1.38 },
    48: { tint: 'warm', fog: 1.15, dimLights: 0.45 },
    49: { fog: 1.4, sky: 'dusk' },
    50: { fog: 1.25, tint: 'warm', dimLights: 0.3 },
    // Akt 3 (51–75): drømmeaktig, nattlig og forvrengt skala.
    51: { tint: 'cold', fog: 1.15 },
    53: { fog: 1.02, tint: 'cold', bright: 1.06 },
    54: { fog: 1.18, tint: 'warm', sky: 'dusk' },
    55: { fog: 1.15, tint: 'warm' },
    56: { fog: 1.28, tint: 'cold' },
    57: { fog: 1.32, tint: 'warm', dimLights: 0.4 },
    60: { fog: 1.15, tint: 'cold' },
    61: { fog: 1.2, sky: 'overcast' },
    62: { fog: 1.3, tint: 'cold', sky: 'night' },
    64: { tint: 'shifting', fog: 1.35 },
    65: { fog: 1.28, dimLights: 0.5 },
    66: { fog: 1.3, tint: 'green', dimLights: 0.4 },
    67: { fog: 1.45, tint: 'cold', dimLights: 0.45 },
    68: { tint: 'cold', fog: 1.22 },
    69: { tint: 'warm', fog: 1.18 },
    70: { tint: 'warm', fog: 1.3, dimLights: 0.5 },
    73: { fog: 1.25 },
    74: { fog: 1.5, tint: 'cold', dimLights: 0.45 },
    75: { tint: 'shifting', fog: 1.35 },
    // Akt 4 (76–100): oppløsning, stillhet og veien hjem mot butikken.
    76: { tint: 'warm', fog: 1.45, dimLights: 0.45, flooded: true },
    77: { fog: 1.1, tint: 'cold' },
    79: { tint: 'warm', fog: 1.38, dimLights: 0.45 },
    80: { tint: 'warm', fog: 1.25, dimLights: 0.35 },
    82: { fog: 1.5, sky: 'dusk' },
    83: { tint: 'cold', fog: 1.3 },
    84: { tint: 'green', fog: 1.35 },
    85: { tint: 'green', fog: 1.2, sky: 'golden' },
    86: { tint: 'shifting', fog: 1.18 },
    87: { tint: 'warm', fog: 1.08, sky: 'dusk' },
    88: { tint: 'cold', fog: 1.45, dimLights: 0.5 },
    89: { fog: 1.35, bright: 0.92 },
    91: { tint: 'warm', fog: 1.05, sky: 'golden' },
    92: { tint: 'warm', fog: 0.98, sky: 'golden' },
    93: { tint: 'warm', fog: 1.12, dimLights: 0.35 },
    94: { tint: 'warm', fog: 0.92 },
    95: { tint: 'warm', fog: 0.9 },
    98: { tint: 'cold', fog: 1.25, dimLights: 0.4 },
    99: { tint: 'warm', fog: 0.85, bright: 1.08 },
    100: { tint: 'warm', fog: 0.9 },
  },
});

/** Nivået slik det skal være på dybden depth (endres på stedet). */
export function noclipAmbience(level, depth) {
  if (depth === AMBIENCE.NIGHT_POOL) nightPool(level);
  else if (AMBIENCE.POOL_GLOWS[depth]) level.poolGlow = AMBIENCE.POOL_GLOWS[depth];
  if (AMBIENCE.MOUNTAIN_VIEWS.includes(depth)) level.view = 'alpine';
  const sig = AMBIENCE.SIGNATURES[depth];
  if (sig) {
    if (sig.tint) level.tint = sig.tint;
    if (sig.fog) level.fog = Math.max(0.2, Math.min(3, (level.fog ?? 1) * sig.fog));
    if (sig.bright) level.bright = Math.max(0.3, Math.min(2, (level.bright ?? 1) * sig.bright));
    if (sig.sky) {
      level.sky = sig.sky;
      delete level.skyBlend;
    }
    // De håndbygde scenene (gen/noclip-scenes.js) har lyset og gulvet slik de er bygget: bare fargen, tåken og himmelen.
    if (sig.dimLights && !level.scene) dimCeiling(level, sig.dimLights);
    if (sig.flooded && !level.scene) floodFloor(level);
  }
  if (!level.scene) applyMutations(level, depth);
  return level;
}

/** Taklyset av (armaturene er der, slukket), og lyset kommer fra bassengene. */
function nightPool(level) {
  for (let i = 0; i < level.lights.length; i++) if (level.lights[i] !== LIGHT.NONE) level.lights[i] = LIGHT.BROKEN;
  level.poolGlow = AMBIENCE.POOL_GLOW;
}

/** Slukker en fast andel av taklysene i sjakkmønster så LED-striper, skjermer og gjenværende lamper får rommet. */
function dimCeiling(level, share) {
  let n = 0;
  for (let i = 0; i < level.lights.length; i++) {
    if (level.lights[i] !== LIGHT.ON) continue;
    n++;
    if (((n * 7) % 10) / 10 < share) level.lights[i] = LIGHT.BROKEN;
  }
}

/** Grunt, gangbart speilvann (0,2 m) i midtpartiet av et nivå (f.eks. L22 parkeringshus, L39, L76 T-bane). */
function floodFloor(level) {
  const taken = footprintCells(level);
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let z = 3; z < level.h - 3; z++) {
    for (let x = 10; x < level.w - 10; x++) {
      const i = z * level.w + x;
      if (level.tiles[i] !== TILE.FLOOR || level.floors[i] || taken.has(i)) continue;
      if (dirs.some(([dx, dz]) => getTile(level, x + dx, z + dz) === TILE.DOOR || getTile(level, x + dx, z + dz) === TILE.STAIRS)) continue;
      if (Math.sin(x * 0.35) * Math.cos(z * 0.32) + Math.sin((x + z) * 0.18) > 0.15) {
        level.tiles[i] = TILE.WATER;
        level.depths[i] = 2;
      }
    }
  }
}
