// Felles byggeklosser for skreddersydde bakkenivå-rom i Noclip (gen/noclip-craft.js):
// erstatter gjentakende mezzanin- og sikksakk-baner med ekte flerkammer-arkitektur, katedralhaller,
// intime pustepause-rom, vindusvegger mot betongbyen og innendørs gårdsrom. Ren logikk (ingen three.js).
import { createLevel, TILE, LIGHT } from '../core/level.js';
import { objectFits } from '../core/objects.js';
import { yawFromDir } from '../core/spawn.js';

/** I saler høyere enn TALL (m) bakes taklyset som fra lamper HANG over gulvet (world/lighting.js level.hang), ellers blir gulvet svart. */
export const TALL = 4.4;
export const HANG = 3.4;

/** Nytt håndbygd bakkenivå med fulle vegger i utgangspunktet og gang-margin i vest/øst. */
export function craftLevel({ theme, variant, w = 56, h = 32, height = 4.5, fog, bright, name = '', margin = 8 }) {
  const level = createLevel({ theme, w, h, height, name });
  if (variant) level.variant = variant;
  if (fog !== undefined) level.fog = fog;
  if (bright !== undefined) level.bright = bright;
  if (height > TALL) level.hang = HANG;
  level.tiles.fill(TILE.WALL);
  level.scene = 'craft'; // håndbygd: stemningen og spesialrommene overskriver det ikke
  const cz = h >> 1;
  level.seamBand = [cz - 3, cz + 3];
  level.spawn = { x: margin + 1.5, z: cz + 0.5, a: yawFromDir(1, 0) };
  return { level, m: margin, cz, x0: margin, x1: w - margin - 1 };
}

/** Graver ut et rektangulært rom [x0, z0, x1, z1] (inkl.) med valgfritt gulv, takhøyde (dm), dekke og lamper. */
export function carve(level, [x0, z0, x1, z1], { ceil = 0, floor = 0, finish, lamp = 6, light = LIGHT.ON } = {}) {
  const { w, h } = level;
  for (let z = Math.max(1, z0); z <= Math.min(h - 2, z1); z++) {
    for (let x = Math.max(1, x0); x <= Math.min(w - 2, x1); x++) {
      const i = z * w + x;
      level.tiles[i] = TILE.FLOOR;
      level.floors[i] = floor;
      if (ceil) level.ceilings[i] = ceil;
      if (finish !== undefined) level.finish[i] = finish;
      if (lamp && (x - x0) % lamp === (lamp >> 1) && (z - z0) % lamp === (lamp >> 1)) {
        level.lights[i] = light;
      }
    }
  }
}

/** Åpner en passasje mellom rom (tilsvarende carve uten nye lamper). */
export function passage(level, r, ceil = 0, floor = 0) {
  carve(level, r, { ceil, floor, lamp: 0 });
}

/** Setter en rad med søyler langs (xs × zs). */
export function pillars(level, xs, zs) {
  for (const z of zs) for (const x of xs) level.tiles[z * level.w + x] = TILE.PILLAR;
}

/** Setter yttervinduer i nordveggen (z = 0) eller sørveggen (z = h - 1) så betongbyen synes ute. */
export function cityWindows(level, side, fromX, toX, step = 3) {
  const z = side === 'N' ? 0 : level.h - 1;
  const innerZ = side === 'N' ? 1 : level.h - 2;
  for (let x = fromX; x <= toX; x += step) {
    if (level.tiles[innerZ * level.w + x] === TILE.FLOOR) {
      level.meta[z * level.w + x] |= 1;
    }
  }
}

/** Et grunt vannbasseng (r ruter hver vei fra midten), som fontenene må stå i: 0,3 m dypt, uten lamper over. */
export function basin(level, cx, cz, r, depth = 3) {
  for (let z = cz - r; z <= cz + r; z++) for (let x = cx - r; x <= cx + r; x++) {
    const i = z * level.w + x;
    level.tiles[i] = TILE.WATER;
    level.depths[i] = depth;
    level.floors[i] = 0;
    level.lights[i] = LIGHT.NONE;
  }
}

/** Setter inn gjenstand trygt (bare hvis den passer). */
export function put(level, o) {
  const next = [...level.objects, o];
  if (!objectFits({ ...level, objects: next }, o, next)) return null;
  level.objects = next;
  return o;
}

/** Retningen (rot) som har forsiden mot (dx, dz): 0 = +z, 1 = −x, 2 = −z, 3 = +x (FACING). */
export function face(dx, dz) {
  return Math.abs(dx) >= Math.abs(dz) ? (dx >= 0 ? 3 : 1) : (dz >= 0 ? 0 : 2);
}
