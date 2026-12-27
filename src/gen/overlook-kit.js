// Byggesett for forhøyede utsiktsnivåer i Noclip (gen/noclip-overlooks.js):
// man går oppe på en gangbro, balkong, mezzanin eller betongpromenade med rekkverk (core/railings.js)
// og ser ned på en utilgjengelig verden under (level.below = 1, så ting/sperrer aldri legges nede).
// Gangene inn (vest) og ut (øst) ligger alltid i høyden `floor` (gen/zones.js zoneBase). Ren logikk.
import { createLevel, TILE, LIGHT } from '../core/level.js';
import { DOOR, setDoor } from '../core/doors.js';
import { OBJECTS, objectFits } from '../core/objects.js';
import { FACING } from '../core/object-pose.js';
import { yawFromDir } from '../core/spawn.js';
import { attachBridge, makeRibbonBridge } from '../core/curved-bridges.js';
import { fillRect } from './util.js';

/** Retningen (rot 0–3) som peker mest mot (dx, dz). */
export const facing = (dx, dz) => FACING.reduce((best, [fx, fz], k) => (fx * dx + fz * dz > FACING[best][0] * dx + FACING[best][1] * dz ? k : best), 0);

/**
 * Lager grunnskjelettet for et utsiktsnivå med én av ti svært ulike arkitekturformer:
 *   ring      – firkantet mezzanin langs alle fire vegger (brukes sparsomt)
 *   bridge    – høy gangbro rett gjennom midten med åpent stup på begge sider
 *   catwalk   – syltynn 2-ruters hengebro tvers over en gigantisk sal (ren svimmelhet!)
 *   diagbridge– diagonal, trappet viadukt som skjærer på skrå fra nordvest til sørøst over en enorm hall
 *   colonnade – høy himmelgang med monumentale søylevinduer langs sidene som rammer inn utsikten under
 *   pier      – gangbro med en bred utsikts-piren/T-balkong som stikker langt ut i en enorm hall
 *   canyon    – smal høy fjellhylle langs én side av en 14–15 m høy, dypt nedsenket kløft
 *   north/south – bred promenade langs nord- eller sørveggen
 *   en funksjon (x, z, ruter) => boolean – nivået tegner gangen selv (gen/overlook-scenes-b.js og -c.js)
 *   dual/twinbridge/island/zigzag/archway – utstikkere, svevende øyer, doble sjakter og S-viadukter
 * Alle former har en 3 ruter bred forhøyet stripe i vest (x0..x0+2) og øst (x1-2..x1) så enhver skjøt treffer gulvet.
 */
export function buildOverlook({
  theme, variant = null, w = 64, h = 40, floor = 4.5, height = 9.5,
  shape = 'ring', margin = 8, fog = 0.28, bright = 1.2, hang = 3.4,
  waves = 0, wildWaves = false, poolGlow = null, lampStep = 4, hallLamp = 5, name = 'Overlook',
}) {
  const level = createLevel({ theme, w, h, height, name });
  if (variant) level.variant = variant;
  const [x0, x1, z0, z1] = [margin, w - margin - 1, 1, h - 2];
  const [cx, cz] = [Math.floor((x0 + x1) / 2), Math.floor((z0 + z1) / 2)];
  fillRect(level, x0, z0, x1, z1, TILE.FLOOR);

  const W = 3; // bredde på gangen i endene og langs veggene
  const up = (x, z) => {
    if (x < x0 + W || x > x1 - W) return true; // vest- og østkantene: tar imot alle skjøter
    if (typeof shape === 'function') return shape(x, z, { x0, x1, z0, z1, cx, cz }); // nivået tegner gangen sin selv
    if (shape === 'ring') return z < z0 + W || z > z1 - W;
    if (shape === 'north') return z < z0 + W + 1;
    if (shape === 'south') return z > z1 - W - 1;
    if (shape === 'bridge') return Math.abs(z - cz) <= 1;
    if (shape === 'dual') {
      if (z < z0 + W || z > z1 - W) return true;
      return Math.abs(x - cx) <= 2 && z < z0 + W + 4; // utstikker-balkong i midten
    }
    if (shape === 'zigzag') {
      const zA = z0 + 5, zB = z1 - 5;
      if (x <= cx - 2) return Math.abs(z - zA) <= 1;
      if (x >= cx + 2) return Math.abs(z - zB) <= 1;
      return z >= zA - 1 && z <= zB + 1; // tverrbro i midten
    }
    if (shape === 'island') {
      // Smal gangbro inn til en svevende sentral øy-plattform (360° utsikt over dypet rundt).
      if (Math.abs(x - cx) <= 5 && Math.abs(z - cz) <= 4) return true;
      return Math.abs(z - cz) <= 1;
    }
    if (shape === 'twinbridge') {
      // To parallelle høye gangbroer (nord og sør) + en midtbro som deler dypet i to separate sjakter.
      if (z < z0 + W || z > z1 - W) return true;
      return Math.abs(x - cx) <= 1;
    }
    if (shape === 'archway') {
      // Bred nord- og sørpromenade som rammer inn en nedsenket amfisal i midten.
      if (z < z0 + W + 1 || z > z1 - W - 1) return true;
      return Math.abs(x - cx) <= 2 && z < z0 + W + 4;
    }
    if (shape === 'catwalk') {
      // Syltynn 2-ruters hengebro tvers gjennom midten av en gigantisk hall.
      return z === cz || z === cz - 1;
    }
    if (shape === 'diagbridge') return false; // legges som ekte buet gangbro (core/curved-bridges.js) under
    if (shape === 'colonnade') {
      // Høy midtbro med monumentale bue-/søyleåpninger langs begge kanter.
      return Math.abs(z - cz) <= 2;
    }
    if (shape === 'pier') {
      // Lang bro i nord + en bred T-pir som stikker helt ut i midten av den gigantiske hallen.
      if (z < z0 + W) return true;
      return Math.abs(x - cx) <= 2 && z <= cz + 4;
    }
    if (shape === 'canyon') {
      // Smal, dramatisk 2-ruters betong-/galleri-hylle helt langs kanten av en enorm kløft.
      return z < z0 + 2;
    }
    return z < z0 + W || z > z1 - W;
  };

  level.below = new Uint8Array(w * h);
  for (let z = z0; z <= z1; z++) {
    for (let x = x0; x <= x1; x++) {
      const i = z * w + x;
      level.ceilings[i] = Math.round(height * 10);
      if (up(x, z)) level.floors[i] = Math.round(floor * 10);
      else level.below[i] = 1;
    }
  }

  // For 'diagbridge': jevnt buet S-viadukt mellom vest- og østavsatsen uten sikksakk-trinn.
  if (shape === 'diagbridge') {
    const [zA, zB] = [z0 + 5.5, z1 - 4.5];
    attachBridge(level, makeRibbonBridge({
      y: floor, halfWidth: 2.0, xStart: x0 + W, xEnd: x1 - W + 1,
      zAt: (t) => zA + (zB - zA) * (3 * t * t - 2 * t * t * t),
      segments: 56, pillars: [0.33, 0.67],
    }));
  }

  // For 'colonnade': plasser monumentale søyler langs begge kanter av himmelgangen så utsikten rammes inn som vinduer.
  if (shape === 'colonnade') {
    for (let x = x0 + W + 3; x <= x1 - W - 3; x += 5) {
      level.tiles[(cz - 2) * w + x] = TILE.PILLAR;
      level.tiles[(cz + 2) * w + x] = TILE.PILLAR;
    }
  }

  // Lys langs gangbroen og høye hall-lamper over salen nede.
  for (let z = z0; z <= z1; z++) {
    for (let x = x0; x <= x1; x++) {
      const i = z * w + x;
      if (up(x, z)) {
        if (typeof shape === 'function') {
          if ((x - x0) % lampStep === 1 && (z - z0) % lampStep === 1) level.lights[i] = LIGHT.ON;
        } else if ((x + z) % lampStep === 0 && (x === x0 + 1 || x === x1 - 1 || z === z0 + 1 || z === z1 - 1 || z === cz)) {
          level.lights[i] = LIGHT.ON;
        }
      } else if (hallLamp > 0 && (x - x0) % hallLamp === 2 && (z - z0) % hallLamp === 2) {
        level.lights[i] = LIGHT.ON;
      }
    }
  }

  level.spawn = { x: x0 + 1.5, z: cz + 0.5, a: yawFromDir(1, 0) };
  level.fog = fog;
  level.bright = bright;
  level.hang = hang;
  if (waves) level.waves = waves;
  if (wildWaves) level.wildWaves = true;
  if (poolGlow) level.poolGlow = poolGlow;
  level.mezzanine = { floor, hall: [x0 + W, z0 + W, x1 - W, z1 - W] };

  // Beregn det største åpne nedsenkede rektangelet (til møblering og utsikt nede).
  const bx0 = x0 + W + 1;
  const bx1 = x1 - W - 1;
  const bz0 = shape === 'north' ? z0 + W + 2 : shape === 'ring' || shape === 'dual' ? z0 + W + 1 : z0 + 1;
  const bz1 = shape === 'south' ? z1 - W - 2 : shape === 'ring' || shape === 'dual' ? z1 - W - 1 : z1 - 1;
  return { level, box: { x0, x1, z0, z1, bx0, bx1, bz0, bz1, cx, cz }, up };
}

/** Legger inn et objekt hvis ID-en finnes og objectFits() godkjenner det (hindrer kollisjonsfeil). */
export function safeAdd(level, o) {
  if (!o || !OBJECTS[o.id]) return false;
  if (o.x < 1 || o.z < 1 || o.x >= level.w - 1 || o.z >= level.h - 1) return false;
  const next = [...level.objects, o];
  if (!objectFits({ ...level, objects: next }, o, next)) return false;
  level.objects = next;
  return true;
}

/** Oversvømmer et rektangel nede i salen med vann (rører aldri den forhøyede gangen). */
export function fillWater(level, x0, z0, x1, z1, depth = 16) {
  const { w, h, below } = level;
  for (let z = Math.max(1, z0); z <= Math.min(h - 2, z1); z++) {
    for (let x = Math.max(1, x0); x <= Math.min(w - 2, x1); x++) {
      const i = z * w + x;
      if (!below[i]) continue;
      level.tiles[i] = TILE.WATER;
      level.depths[i] = depth;
      level.floors[i] = 0;
    }
  }
}

/** Bygger en betongblokk / et tårn / en søyle nede i den nedsenkede salen (hevet gulv, eller vegg helt opp med wall). */
export function addBlock(level, x0, z0, x1, z1, floorDm = 0, wall = false) {
  const { w, h, below } = level;
  for (let z = Math.max(1, z0); z <= Math.min(h - 2, z1); z++) {
    for (let x = Math.max(1, x0); x <= Math.min(w - 2, x1); x++) {
      const i = z * w + x;
      if (!below[i]) continue;
      if (wall) {
        level.tiles[i] = TILE.WALL;
        level.lights[i] = 0;
      } else {
        level.tiles[i] = TILE.FLOOR;
        level.floors[i] = floorDm;
      }
    }
  }
}

/** Maler gulvbelegg (FINISH.*) nede i salen. */
export function paintBelow(level, x0, z0, x1, z1, fin) {
  const { w, h, below } = level;
  for (let z = Math.max(1, z0); z <= Math.min(h - 2, z1); z++) {
    for (let x = Math.max(1, x0); x <= Math.min(w - 2, x1); x++) {
      const i = z * w + x;
      if (below[i] && level.tiles[i] === TILE.FLOOR) level.finish[i] = fin;
    }
  }
}

/** Legger en farget LED-stripe på nord- og sørveggen: z0 og z1 er veggrutene (en stripe på gulvruter vises ikke, core/leds.js). */
export function rimLeds(level, x0, z0, x1, z1, color) {
  const { w } = level;
  for (let x = x0; x <= x1; x++) {
    level.leds[z0 * w + x] = color;
    level.leds[z1 * w + x] = color;
  }
}

/**
 * Bygger et lite låsbart siderom (4×4 innvendig gulv) i ganghøyden oppe på balkongen, med én lukket dør ut mot
 * gangveien (for LOCK_LEVELS, så lockDoor alltid finner et ekte, nåbart rom bak en dør).
 */
export function addLockRoom(level, rx0, rz0, doorSide = 'south', floorDm = 45) {
  const { w } = level;
  const rx1 = rx0 + 5;
  const rz1 = rz0 + 5;
  for (let z = rz0; z <= rz1; z++) {
    for (let x = rx0; x <= rx1; x++) {
      const i = z * w + x;
      const border = x === rx0 || x === rx1 || z === rz0 || z === rz1;
      level.tiles[i] = border ? TILE.WALL : TILE.FLOOR;
      level.floors[i] = border ? 0 : floorDm;
      level.below[i] = 0;
      level.lights[i] = !border && x === rx0 + 2 && z === rz0 + 2 ? LIGHT.ON : 0;
    }
  }
  const dx = doorSide === 'west' ? rx0 : doorSide === 'east' ? rx1 : rx0 + 2;
  const dz = doorSide === 'north' ? rz0 : doorSide === 'south' ? rz1 : rz0 + 2;
  const di = dz * w + dx;
  level.tiles[di] = TILE.DOOR;
  level.floors[di] = floorDm;
  level.below[di] = 0;
  setDoor(level, dx, dz, DOOR.CLOSED);
}

