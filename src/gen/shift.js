// Night Shift: et vaktrom midt i en stor hall (navet), med åtte fløyer rundt, hver i sitt tema. Alt er fast – likt for alle, hver
// natt. Navet og fløyene er egne nivåer (egne verdener i 3D), lagt rundt navet; mellom navet og hver fløy er en lukket dør (en dør til
// ingensteds i begge), så verdenene aldri trenger å henge sammen: den høye «kommer» gjennom døren når ingen ser (gen/shift-ai.js).
// Her: nivåene, plasseringen, punktene den høye står på og kameraene som ser dem. Ren logikk.
import { createLevel, TILE, LIGHT, getTile } from '../core/level.js';
import { DOOR, setDoor } from '../core/doors.js';
import { ceilingAt, floorAt } from '../core/heights.js';
import { generateLevel } from './index.js';
import { reachableCells } from './tapes.js';
import { lineOfSight, cellHeights } from '../world/sightline.js';

export const SHIFT = {
  HUB: { theme: 'mall', w: 34, h: 34, height: 6 },
  ROOM: { w: 9, h: 5, ceil: 27 }, // vaktrommet midt i navet (dm)
  WING: { w: 34, h: 28 },
  NODES: 5, // punkter i hver fløy (det innerste ved døren til navet med)
  SPACING: 7, // m mellom punktene i en fløy
  CAM: [4, 10], // m fra punktet kameraet henger
  CAM_NEAR: 1.5, // m: i et lite rom (badet på hotellet) får det henge nærmere, når ingenting lenger unna ser punktet
  APART: 70, // m mellom navet og fløyene (de ses aldri fra hverandre)
  SEED: 31337,
};

/** De åtte fløyene, i rekkefølgen de åpnes (natt n har n + 1): tema, side av navet (N, E, S, W) og plass på siden (0, 1). */
export const WINGS = [
  { theme: 'office', side: 'N', slot: 0 },
  { theme: 'school', side: 'E', slot: 0 },
  { theme: 'pool', side: 'S', slot: 0 },
  { theme: 'hotel', side: 'W', slot: 0 },
  { theme: 'ward', side: 'N', slot: 1 },
  { theme: 'playroom', side: 'E', slot: 1 },
  { theme: 'garage', side: 'S', slot: 1 },
  { theme: 'backrooms', side: 'W', slot: 1 },
];

const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
/** Retningen ut av navet på hver side, og kanten av en fløy som vender mot navet. */
const OUT = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };

/** Ruten i kanten av navet der døren til fløyen står. */
export function hubDoor(side, slot, { w, h } = SHIFT.HUB) {
  const along = (n) => Math.round((n * (slot ? 2 : 1)) / 3);
  return side === 'N' ? [along(w), 0] : side === 'S' ? [along(w), h - 1] : side === 'W' ? [0, along(h)] : [w - 1, along(h)];
}

/** Navet: en hall med søyler og lys, vaktrommet i midten (vinduer rundt, dør mot sør, pult med skjermer) og en dør til hver fløy. */
export function hubLevel() {
  const { theme, w, h, height } = SHIFT.HUB;
  const level = createLevel({ theme, w, h, height, name: 'The Watch' });
  for (let z = 1; z < h - 1; z++) for (let x = 1; x < w - 1; x++) level.tiles[z * w + x] = TILE.FLOOR;
  const room = guardRoom(level);
  for (let z = 4; z < h - 3; z += 7) for (let x = 4; x < w - 3; x += 7) if (!near(room, x, z, 2)) level.tiles[z * w + x] = TILE.PILLAR;
  for (let z = 3; z < h - 2; z += 5) for (let x = 3; x < w - 2; x += 5) if (level.tiles[z * w + x] === TILE.FLOOR && !near(room, x, z, 0)) level.lights[z * w + x] = LIGHT.ON;
  for (const { side, slot } of WINGS) {
    const [x, z] = hubDoor(side, slot);
    level.tiles[z * w + x] = TILE.DOOR;
    setDoor(level, x, z, DOOR.CLOSED);
  }
  level.objects = [
    ...room.glass,
    { id: 'desk', x: room.cx, z: room.z0 + 1, rot: 0 }, { id: 'tv', x: room.cx, z: room.z0 + 1, rot: 0 }, // skjermene (view3d viser kameraene)
    { id: 'officechair', x: room.cx, z: room.z0 + 2, rot: 2 }, { id: 'clock', x: room.cx, z: room.z0 + 1, rot: 0 },
    // Et vaktrom: pulter langs nordveggen (en terminal og telefonen, papirer, lampe og skrivemaskin, kaffen ved skjermene), arkivskap og
    // skuffeseksjon mot øst, vannkjøler og en ekstra stol mot vest. Småtingene står oppå pultene i naborutene (pultene er brede).
    { id: 'moderndesk', x: room.cx - 2, z: room.z0 + 1, rot: 0 }, { id: 'retropcterminal', x: room.cx - 2, z: room.z0 + 1, rot: 0 },
    { id: 'deskphone', x: room.cx - 3, z: room.z0 + 1, rot: 0 }, { id: 'mug', x: room.cx - 1, z: room.z0 + 1, rot: 0 },
    { id: 'moderndesk', x: room.cx + 2, z: room.z0 + 1, rot: 0 }, { id: 'papers', x: room.cx + 2, z: room.z0 + 1, rot: 0 },
    { id: 'desklamp', x: room.cx + 1, z: room.z0 + 1, rot: 0 }, { id: 'typewriter', x: room.cx + 3, z: room.z0 + 1, rot: 0 },
    { id: 'filecabinet', x: room.x1 - 1, z: room.cz, rot: 3 }, { id: 'drawerunit', x: room.x1 - 1, z: room.z1 - 1, rot: 3 },
    { id: 'watercooler', x: room.x0 + 1, z: room.cz, rot: 1 }, { id: 'foldingchair', x: room.x0 + 1, z: room.z1 - 1, rot: 1 },
    ...[[8, 8], [w - 9, 8], [8, h - 9], [w - 12, h - 9]].map(([x, z]) => ({ id: 'pottedtree', x, z, rot: 0 })),
    ...[[room.cx - 6, room.cz], [room.cx + 6, room.cz]].map(([x, z]) => ({ id: 'mallbench', x, z, rot: 1 })),
  ];
  level.spawn = { x: room.cx + 0.5, z: room.z0 + 2.5 }; // på stolen, mot skjermene
  level.guard = room;
  return level;
}

const GLASS_HEAD = 22; // dm: bjelken over glassveggene (som gen/floorplan.js)
const near = (r, x, z, m) => x >= r.x0 - m && x <= r.x1 + m && z >= r.z0 - m && z <= r.z1 + m;

/**
 * Vaktrommet: et glassbur midt i hallen, 9 × 5 ruter. Glassveggene (glasswall, tre ruter brede med bjelke over) går rundt, med en
 * murvegg bak pulten midt i nord, en åpen dør midt i sør og murte hjørner; lavere tak inne og ett lys. Objektene settes inn av hubLevel.
 */
function guardRoom(level) {
  const { w: rw, h: rh, ceil } = SHIFT.ROOM;
  const x0 = Math.floor((level.w - rw) / 2), z0 = Math.floor((level.h - rh) / 2);
  const r = { x0, z0, x1: x0 + rw - 1, z1: z0 + rh - 1, cx: x0 + Math.floor(rw / 2), cz: z0 + Math.floor(rh / 2), glass: [] };
  for (let z = r.z0; z <= r.z1; z++) {
    for (let x = r.x0; x <= r.x1; x++) {
      const i = z * level.w + x;
      const edge = x === r.x0 || x === r.x1 || z === r.z0 || z === r.z1;
      level.tiles[i] = edge ? TILE.WALL : TILE.FLOOR;
      if (!edge) level.ceilings[i] = ceil;
    }
  }
  // Glassfeltene: midt i hver tredjedel av nord- og sørveggen, og midt på sideveggene.
  const glass = [[r.cx - 2, r.z0, 0], [r.cx + 2, r.z0, 0], [r.cx - 2, r.z1, 0], [r.cx + 2, r.z1, 0], [r.x0, r.cz, 1], [r.x1, r.cz, 1]];
  for (const [gx, gz, rot] of glass) {
    for (const k of [-1, 0, 1]) {
      const [cx, cz] = rot ? [gx, gz + k] : [gx + k, gz];
      level.tiles[cz * level.w + cx] = TILE.FLOOR;
      level.ceilings[cz * level.w + cx] = GLASS_HEAD;
    }
    r.glass.push({ id: 'glasswall', x: gx, z: gz, rot });
  }
  r.door = [r.cx, r.z1];
  level.tiles[r.z1 * level.w + r.cx] = TILE.DOOR;
  setDoor(level, r.cx, r.z1, DOOR.OPEN); // åpen: man ser ut i hallen – og det som står i døråpningen
  level.lights[r.cz * level.w + r.cx] = LIGHT.ON;
  return r;
}

/** En fløy: et vanlig generert nivå i temaet, uten andre utganger enn døren mot navet (på kanten som vender mot det). */
export function wingLevel(i) {
  const { theme, side } = WINGS[i];
  const level = generateLevel({ theme, w: SHIFT.WING.w, h: SHIFT.WING.h, seed: SHIFT.SEED + i * 101, name: `${theme} wing` });
  // Ingen utganger utenom døren til navet.
  for (let k = 0; k < level.tiles.length; k++) {
    const [x, z] = [k % level.w, Math.floor(k / level.w)];
    if (level.tiles[k] === TILE.DOOR && (x === 0 || z === 0 || x === level.w - 1 || z === level.h - 1)) { level.tiles[k] = TILE.WALL; level.meta[k] = 0; }
  }
  const reach = reachableCells(level, level.spawn.x, level.spawn.z);
  const [ox, oz] = OUT[side];
  const [dx, dz] = [-ox, -oz]; // kanten mot navet: fløyen nord for navet har døren i sør
  const along = dx ? level.h : level.w;
  let best = null;
  for (let a = 1; a < along - 1; a++) {
    const [x, z] = dx ? [dx > 0 ? level.w - 1 : 0, a] : [a, dz > 0 ? level.h - 1 : 0];
    const [ix, iz] = [x - dx, z - dz];
    if (!reach[iz * level.w + ix] || getTile(level, ix, iz) !== TILE.FLOOR) continue;
    const d = Math.abs(a - along / 2);
    if (!best || d < best.d) best = { x, z, d };
  }
  // Ikke gulv inntil kanten (korridorbyggene har en mur rundt): grav en kort gang inn fra kanten, nærmest midten, til gulv man når.
  for (let a = 1; !best && a < along - 1; a++) {
    for (const s of [1, -1]) {
      const m = Math.round(along / 2) + s * Math.ceil(a / 2) * (a % 2 ? 1 : -1);
      if (best || m < 1 || m > along - 2) continue;
      const [x, z] = dx ? [dx > 0 ? level.w - 1 : 0, m] : [m, dz > 0 ? level.h - 1 : 0];
      const dug = [];
      for (let k = 1; k < 10; k++) {
        const [cx, cz] = [x - dx * k, z - dz * k];
        if (reach[cz * level.w + cx] && level.tiles[cz * level.w + cx] === TILE.FLOOR) {
          for (const [gx, gz] of dug) { const j = gz * level.w + gx; level.tiles[j] = TILE.FLOOR; level.meta[j] = 0; level.ceilings[j] = 0; level.floors[j] = 0; }
          best = { x, z, d: 0 };
          break;
        }
        if (getTile(level, cx, cz) !== TILE.WALL) break; // noe annet i veien (vann, dør, trapp)
        dug.push([cx, cz]);
      }
    }
  }
  if (!best) throw new Error(`Night Shift: ingen dør mot navet i ${theme}`);
  level.tiles[best.z * level.w + best.x] = TILE.DOOR;
  level.meta[best.z * level.w + best.x] = 0;
  setDoor(level, best.x, best.z, DOOR.CLOSED);
  level.door = [best.x, best.z];
  level.inside = [best.x - dx, best.z - dz];
  // Ingen by rundt (world/city-around.js): fløyene ligger tett rundt navet, og hver fikk ellers sin egen by på 1,2 km
  // med tårn der de andre fløyene står – vaktrommet falt til ~2 bilder/s, og gjenstandene ble aldri ferdig bakt.
  level.city = false;
  return level;
}

/** Hvor fløy i ligger i verden (ruter, navet i origo): langt ut på sin side, de to på samme side ved siden av hverandre. */
export function wingOffset(i, wing) {
  const { side, slot } = WINGS[i];
  const { w, h } = SHIFT.HUB;
  const s = slot ? 1 : -1;
  const gap = SHIFT.APART;
  if (side === 'N') return [w / 2 + (s > 0 ? 4 : -4 - wing.w), -gap - wing.h];
  if (side === 'S') return [w / 2 + (s > 0 ? 4 : -4 - wing.w), h + gap];
  if (side === 'W') return [-gap - wing.w, h / 2 + (s > 0 ? 4 : -4 - wing.h)];
  return [w + gap, h / 2 + (s > 0 ? 4 : -4 - wing.h)];
}

/** Avstanden i ruter (4 retninger) fra ruten `from` innenfor masken. */
function steps(level, mask, [fx, fz]) {
  const dist = new Int32Array(mask.length).fill(-1);
  const start = fz * level.w + fx;
  dist[start] = 0;
  const queue = [start];
  for (let k = 0; k < queue.length; k++) {
    const i = queue[k], x = i % level.w, z = Math.floor(i / level.w);
    for (const [ex, ez] of DIRS) {
      const j = (z + ez) * level.w + x + ex;
      if (x + ex < 0 || x + ex >= level.w || z + ez < 0 || z + ez >= level.h || !mask[j] || dist[j] >= 0) continue;
      dist[j] = dist[i] + 1;
      queue.push(j);
    }
  }
  return dist;
}

/** Punktene i en fløy, fra det innerste til det ved døren: spredt (SPACING) i det man når fra døren. */
export function wingNodes(level) {
  const [ix, iz] = level.inside;
  const mask = reachableCells(level, ix + 0.5, iz + 0.5);
  const dist = steps(level, mask, [ix, iz]);
  const cells = [];
  for (let i = 0; i < dist.length; i++) if (dist[i] > 0 && level.tiles[i] === TILE.FLOOR) cells.push(i);
  cells.sort((a, b) => dist[b] - dist[a]);
  const picked = [];
  for (const i of cells) {
    if (picked.length >= SHIFT.NODES - 1) break;
    const [x, z] = [i % level.w, Math.floor(i / level.w)];
    if (picked.every(([px, pz]) => Math.hypot(px - x, pz - z) >= SHIFT.SPACING)) picked.push([x, z, dist[i]]);
  }
  // En vei: fra det innerste til det nærmeste (gått) av de som er igjen, så den høye kommer nærmere uten å hoppe fram og tilbake.
  picked.sort((a, b) => b[2] - a[2]);
  const route = picked.length ? [picked.shift()] : [];
  while (picked.length) {
    const [cx, cz] = route.at(-1);
    const from = steps(level, mask, [cx, cz]);
    picked.sort((a, b) => from[a[1] * level.w + a[0]] - from[b[1] * level.w + b[0]]);
    route.push(picked.shift());
  }
  return [...route.map(([x, z]) => [x, z]), [ix, iz]];
}

/** Krysser linjen fra (ax, az) til (bx, bz) en dørrute? */
function doorBetween(level, ax, az, bx, bz) {
  const n = Math.ceil(Math.hypot(bx - ax, bz - az) * 4);
  for (let k = 1; k < n; k++) if (getTile(level, Math.floor(ax + ((bx - ax) * k) / n), Math.floor(az + ((bz - az) * k) / n)) === TILE.DOOR) return true;
  return false;
}

/** Et kamera som ser punktet (x, z): høyt oppe, inntil en vegg, med fri sikt til midten av punktet. Lokale koordinater, eller null. */
export function placeCamera(level, cell, heights = cellHeights(level)) {
  return cameraFrom(level, cell, heights, SHIFT.CAM[0]) ?? cameraFrom(level, cell, heights, SHIFT.CAM_NEAR);
}

function cameraFrom(level, [nx, nz], heights, near) {
  const target = [nx + 0.5, floorAt(level, nx, nz) + 1.2, nz + 0.5];
  let best = null;
  for (let z = nz - SHIFT.CAM[1]; z <= nz + SHIFT.CAM[1]; z++) {
    for (let x = nx - SHIFT.CAM[1]; x <= nx + SHIFT.CAM[1]; x++) {
      if (getTile(level, x, z) !== TILE.FLOOR) continue;
      const d = Math.hypot(x - nx, z - nz);
      if (d < near || d > SHIFT.CAM[1]) continue;
      const walls = DIRS.filter(([ex, ez]) => getTile(level, x + ex, z + ez) === TILE.WALL).length;
      if (!walls) continue;
      // Ikke nær en lampe (den blender bildet), og ingen dør i veien (den kan stå halvåpen).
      let lamp = 0;
      for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) if (level.lights[(z + dz) * level.w + x + dx]) lamp += 3 - Math.max(Math.abs(dx), Math.abs(dz));
      if (doorBetween(level, x + 0.5, z + 0.5, nx + 0.5, nz + 0.5)) continue;
      const y = Math.min(ceilingAt(level, x, z) - 0.45, floorAt(level, x, z) + 2.6);
      if (!lineOfSight(level, x + 0.5, z + 0.5, target[0], target[2], heights, y, target[1])) continue;
      const score = walls * 2 + Math.min(d, 7) - lamp * 3;
      if (!best || score > best.score) best = { pos: [x + 0.5, y, z + 0.5], look: target, score };
    }
  }
  return best && { pos: best.pos, look: best.look };
}
