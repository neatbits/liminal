// Surveyorens dør i Noclip. Nivå 58 (brev 58: «S-3. S-2. Then a door, an ordinary door with a handle, and on it, in chalk:
// "S – STOPPED HERE. WAITING. KNOCK IF YOU'RE ELLIS."»): et lavt, tomt parkeringshus med betongpilarer og noen biter under
// presenning. Krittet S-3 og S-2 står på to pilarer på vei inn, og innerst står en betongkasse med en vanlig dør og krittet ved
// siden av. Døren går ikke opp; man banker (nivåets sperreting, gen/gate-items.js). Nivå 59 (brev 59: «a room exactly the size of
// a person lying down, carpeted, with a lamp. The lamp was on.»): et åpent jorde i ettermiddagslys, en grussti gjennom det, og midt
// ute et bitte lite hus med døren – inne er det plass til én som ligger, og en lampe som står på (sperretingen). Ren logikk.
import { createLevel, TILE, LIGHT } from '../core/level.js';
import { DOOR, setDoor } from '../core/doors.js';
import { yawFromDir } from '../core/spawn.js';
import { fillRect, fillInterior } from './util.js';
import { paintPath } from './meadow.js';
import { hall, lightGrid, put } from './scene-kit.js';

export const SURVEYOR = {
  SIZE: [62, 34],
  HEIGHT: 2.5, // m: lavt, som et parkeringshus
  PIER: [8, 7], // ruter mellom pilarene (x, z); hver pilar er 1 × 3 ruter
  BLOCK: [5, 7], // betongkassen med døren (x, z)
  MARKS: [16, 8], // m vest for døren der S-3 og S-2 står (omtrent)
  CARS: 0.3, // andelen plasser mellom pilarene med en bil under presenning
  // Krittet (gen/story.js CHALK): S-3 og S-2 på pilarene, teksten ved døren.
  CHALK: { s3: 16, s2: 17, door: 11 },
};

export const LAMP_ROOM = {
  SIZE: [64, 40],
  HOUSE: [4, 3], // ruter med veggene: inne 2 × 1, plass til én som ligger
};

/** Pilarene: [{ x, z }] (øverste rute; pilaren er x, z … z + 2), utenom kassen (med en rute luft rundt). */
function piers(level, [x0, z0, x1, z1], block) {
  const out = [];
  const [px, pz] = SURVEYOR.PIER;
  for (let x = x0 + 5; x <= x1 - 4; x += px) {
    for (let z = z0 + 2; z + 2 <= z1 - 2; z += pz) {
      if (x >= block.x0 - 2 && x <= block.x1 + 2 && z + 2 >= block.z0 - 2 && z <= block.z1 + 2) continue;
      out.push({ x, z });
    }
  }
  return out;
}

export function surveyorLevel(rand, name, { margin = 8 } = {}) {
  const { SIZE, HEIGHT, BLOCK, MARKS, CARS, CHALK } = SURVEYOR;
  const { level, x0, x1, z0, z1 } = hall('garage', SIZE, HEIGHT, name, margin);
  // Kassen innerst mot øst, et stykke fra østveggen (gangen ut graves gjennom der), midt i høyden pluss/minus litt.
  const bz = Math.floor((z0 + z1) / 2) - 3 + Math.floor(rand() * 3) - 1;
  const block = { x0: x1 - 6 - BLOCK[0] + 1, z0: bz, x1: x1 - 6, z1: bz + BLOCK[1] - 1 };
  fillRect(level, block.x0, block.z0, block.x1, block.z1, TILE.WALL);
  const all = piers(level, [x0, z0, x1, z1], block);
  for (const p of all) fillRect(level, p.x, p.z, p.x, p.z + 2, TILE.WALL);
  // Døren og krittet på vestsiden av kassen (rot 1: forsiden mot vest, veggen bak i øst).
  const doorZ = block.z0 + 4;
  put(level, 'walldoor', block.x0 - 1, doorZ, 1, { gateSpot: true });
  put(level, 'chalk', block.x0 - 1, doorZ - 2, 1, { v: CHALK.door });
  // S-3 og S-2 på vestsiden av de pilarene som ligger nærmest veien inn mot døren.
  const near = (dist) => all.filter((p) => p.x < block.x0 - 3).sort((a, b) => Math.hypot(a.x - (block.x0 - dist), a.z + 1 - doorZ) - Math.hypot(b.x - (block.x0 - dist), b.z + 1 - doorZ))[0];
  const [s3, s2] = [near(MARKS[0]), near(MARKS[1])];
  if (s3) put(level, 'chalk', s3.x - 1, s3.z + 1, 1, { v: CHALK.s3 });
  if (s2 && s2 !== s3) put(level, 'chalk', s2.x - 1, s2.z + 1, 1, { v: CHALK.s2 });
  // Biler under presenning mellom noen av pilarene (langs z, som i båsene), aldri ved de med kritt.
  for (const p of all) if (p !== s3 && p !== s2 && rand() < CARS) put(level, 'coveredcar', p.x + 3, p.z + 1, rand() < 0.5 ? 0 : 2);
  // Lyset: glissent, noen blinker og noen er døde – men over døren brenner det.
  lightGrid(level, [x0, z0, x1, z1], [5, 4], [2, 1]);
  for (let i = 0; i < level.lights.length; i++) {
    if (level.lights[i] !== LIGHT.ON) continue;
    const r = rand();
    level.lights[i] = r < 0.12 ? LIGHT.FLICKER : r < 0.3 ? LIGHT.BROKEN : LIGHT.ON;
  }
  level.lights[doorZ * level.w + block.x0 - 2] = LIGHT.ON;
  return level;
}

/** En rett linje av punkter fra a til b (for grusstien), tett nok for paintPath. */
function segment([ax, az], [bx, bz], step = 0.25) {
  const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / step));
  return Array.from({ length: n + 1 }, (_, k) => [ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]);
}

export function lampRoomLevel(rand, name, { margin = 8 } = {}) {
  const { SIZE: [w, h], HOUSE: [hw, hd] } = LAMP_ROOM;
  const level = createLevel({ theme: 'meadow', w, h, name });
  level.sky = 'day';
  level.edge = margin; // feltet begynner innenfor gangene (gen/zones.js)
  fillInterior(level);
  // Huset et stykke ut i jordet, nord for stien, døren mot sør.
  const hx = Math.floor(w / 2) - 2 + Math.floor(rand() * 5);
  const hz = Math.floor(h / 2) - 6;
  for (let z = hz; z < hz + hd; z++) for (let x = hx; x < hx + hw; x++) level.tiles[z * w + x] = x === hx || x === hx + hw - 1 || z === hz || z === hz + hd - 1 ? TILE.WALL : TILE.FLOOR;
  const door = [hx + 1, hz + hd - 1];
  level.tiles[door[1] * w + door[0]] = TILE.DOOR;
  setDoor(level, ...door, DOOR.CLOSED);
  const lampAt = [hx + 2, hz + 1];
  // På gulvet innerst, ved hodeenden. Den tente lampen er det eneste lyset i huset (ingen taklampe).
  put(level, 'tablelamplit', ...lampAt, 1, { gateSpot: true });
  // Stien fra vest til øst, og en sti opp til døren. En benk ved stien, vendt mot huset.
  const mid = Math.floor(h / 2) + 2;
  paintPath(level, [...segment([margin + 1.5, mid + 0.5], [w / 2, mid + 0.5]), ...segment([w / 2, mid + 0.5], [w - margin - 1.5, mid + 0.5])]);
  paintPath(level, segment([door[0] + 0.5, door[1] + 1.5], [door[0] + 0.5, mid + 0.5]), 1);
  put(level, 'mallbench', door[0] + 4, mid + 2, 2);
  level.spawn = { x: margin + 1.5, z: mid + 0.5, a: yawFromDir(1, 0) };
  level.open = [Math.floor(level.spawn.x), Math.floor(level.spawn.z)]; // det som er ute, regnes herfra (core/houses.js)
  return level;
}
