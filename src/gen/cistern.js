// Cisternen (et sjeldent nivå, gen/rare-levels.js; temaet `cistern` i core/themes-rare.js): en enorm, mørk sal under bakken
// med en skog av tykke, runde søyler som står i ankeldypt, stille vann (søylene står i vannet som i Poolrooms,
// core/pillar-water.js). Lyset kommer bare ned gjennom gitre i taket, langt fra hverandre, og noen av dem er døde. En tørr
// kant i hver ende, med dørene ut. Ren logikk.
import { createLevel, TILE, LIGHT } from '../core/level.js';
import { autoLights } from '../core/ops.js';
import { setPillar } from '../core/pillars.js';
import { DOOR } from '../core/doors.js';
import { yawFromDir } from '../core/spawn.js';
import { getTheme } from '../core/themes.js';
import { fillInterior } from './util.js';
import { exitCandidate } from './exits.js';
import { scaled } from './sizes.js';

export const CISTERN_THEME = 'cistern';
export const CISTERN_DEPTH = 3; // desimeter: til anklene
const LEDGE = 2; // ruter tørr kant i hver ende
const SPACING = 4; // ruter mellom søylene
const PILLAR = 1; // m i diameter

/** Salen, med startpunkt på den tørre kanten i vest. scale: gen/sizes.js. margin: ruter i hver ende uten søyler (gangene i Noclip). */
export function cisternLevel(rand, name, scale = 1, { margin = 0 } = {}) {
  const w = scaled(48 + Math.floor(rand() * 3) * 8, scale, 32);
  const h = scaled(32 + Math.floor(rand() * 3) * 4, scale, 24);
  const level = createLevel({ theme: CISTERN_THEME, w, h, name });
  fillInterior(level);
  // Vannet: alt mellom de tørre kantene.
  for (let z = 1; z < h - 1; z++) {
    for (let x = 1 + LEDGE; x < w - 1 - LEDGE; x++) {
      const i = z * w + x;
      level.tiles[i] = TILE.WATER;
      level.depths[i] = CISTERN_DEPTH;
    }
  }
  // Søyleskogen i et fast rutenett, forskjøvet litt for hver sal.
  const [ox, oz] = [Math.floor(rand() * SPACING), Math.floor(rand() * SPACING)];
  for (let z = 2 + oz; z < h - 2; z += SPACING) {
    for (let x = 2 + LEDGE + ox + margin; x < w - 2 - LEDGE - margin; x += SPACING) {
      if (setPillar(level, x, z, PILLAR)) level.depths[z * w + x] = CISTERN_DEPTH;
    }
  }
  // Gitrene: få og spredt, en del døde (mørke flekker i vannet mellom lysene).
  autoLights(level, { spacing: getTheme(CISTERN_THEME).lightSpacing, rand, broken: 0.2, flicker: 0.06 });
  for (let i = 0; i < level.tiles.length; i++) if (level.tiles[i] === TILE.PILLAR) level.lights[i] = LIGHT.NONE;
  level.spawn = { x: 1.5, z: h / 2, a: yawFromDir(1, 0) };
  // Kastesteiner langs den tørre kanten ved inngangen.
  const midZ = Math.floor(h / 2);
  for (const dz of [-3, -1, 1, 3]) {
    const x = 1 + LEDGE - 1, z = midZ + dz;
    if (z > 2 && z < h - 3 && level.tiles[z * w + x] === TILE.FLOOR) level.objects.push({ id: 'pebble', x, z, rot: 0 });
  }
  // Dørene ut: i endeveggene ved de tørre kantene, ikke rett bak startpunktet.
  for (const [x, z] of [[w - 1, Math.floor(h / 2)], [w - 1, 3], [0, h - 4], [w - 1, h - 4]]) {
    if (!exitCandidate(level, x, z)) continue;
    const i = z * w + x;
    level.tiles[i] = TILE.DOOR;
    level.lights[i] = LIGHT.NONE;
    level.meta[i] = DOOR.CLOSED;
  }
  return level;
}
