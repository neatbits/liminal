// Belønningen for å slå den tomme stolen i LIMEN: «The Brass Keeper» (ren logikk, ingen DOM/Three.js).
// Gir Seam Sense (finner utgang, brev, Surveyor-kassetter og nøkler gjennom vegger) og Gate Step
// (glir rett gjennom én låst dør eller tynn innervegg, med nedkjøling).
import { TILE, getTile } from '../level.js';
import { floorAt, ceilingAt } from '../heights.js';
import { OBJECTS, objectsAt } from '../objects.js';

export const KEEPER = Object.freeze({
  SENSE_SEC: 6.0,    // varighet på gyllen Seam Sense-puls
  GATE_COOLDOWN: 12, // sekunder nedkjøling på Gate Step
});

export const CHAIR_NOTE = Object.freeze({
  title: 'A Note Left on the Board',
  lines: [
    'Most people leave before the Seam moves twice.',
    'You stayed until the Threshold held.',
    'Take the Brass Keeper with you. Press K in the halls — it remembers where the thin walls are, and where the way onward hides.',
    '— The Empty Chair',
  ],
});

/** Har spilleren låst opp The Brass Keeper (ekte seier eller aktiv test-bryter)? */
export function hasBrassKeeper(runs = {}, testOn = false) {
  return Boolean(testOn || (runs?.facts?.limenWins ?? 0) >= 1 || runs?.achievements?.LIMEN_VICTORY);
}

/** Finner opptil tre viktige mål i nivået for Seam Sense: samleobjekter + veien videre. */
export function findSeamTargets(level, px, pz) {
  if (!level) return [];
  const items = [];
  for (const o of level.objects ?? []) {
    let kind = null, label = null, dy = 1.1;
    if (o.id === 'letter') [kind, label, dy] = ['letter', 'Letter', 1.35];
    else if (o.surveyor) [kind, label, dy] = ['tape', 'Surveyor Tape', 0.65];
    else if (o.id === 'key') [kind, label, dy] = ['key', 'Spare Key', 0.75];
    else if (o.gate) [kind, label, dy] = ['gate', 'Threshold Item', 0.9];
    if (!kind) continue;
    const x = o.x + 0.5, z = o.z + 0.5;
    const dist = Math.hypot(x - px, z - pz);
    items.push({ kind, label, x, y: floorAt(level, o.x, o.z) + dy, z, dist });
  }
  items.sort((a, b) => a.dist - b.dist);

  // Velg inntil to ulike samleobjekter (nærmeste av hver type).
  const out = [];
  const seenKinds = new Set();
  for (const it of items) {
    if (seenKinds.has(it.kind)) continue;
    seenKinds.add(it.kind);
    out.push(it);
    if (out.length >= 2) break;
  }

  // Finn utgangen / veien videre (endDoor, butikkveggen, eller østgangen i Noclip).
  let exit = null;
  if (level.endDoor) {
    const { x, z } = level.endDoor;
    exit = { kind: 'exit', label: 'The Grey Door', x: x + 0.5, y: floorAt(level, x, z) + 1.4, z: z + 0.5 };
  } else if (level.noclip) {
    const { x, z } = level.noclip;
    exit = { kind: 'exit', label: 'The Seam Wall', x: x + 0.5, y: floorAt(level, x, z) + 1.35, z: z + 0.5 };
  } else {
    const ex = level.w - 2;
    let sumZ = 0, cnt = 0;
    for (let z = 1; z < level.h - 1; z++) {
      const t = getTile(level, ex, z);
      if (t === TILE.FLOOR || t === TILE.DOOR) { sumZ += z; cnt++; }
    }
    if (cnt > 0) {
      const ez = Math.round(sumZ / cnt);
      exit = { kind: 'exit', label: 'Way Onward', x: ex + 0.5, y: floorAt(level, ex, ez) + 1.4, z: ez + 0.5 };
    }
  }
  if (exit) {
    exit.dist = Math.hypot(exit.x - px, exit.z - pz);
    if (exit.dist > 3.5) out.push(exit);
  }
  return out;
}

const isInside = (level, x, z) => x > 0 && x < level.w - 1 && z > 0 && z < level.h - 1;

function landingFree(level, cx, cz, floorY) {
  if (!isInside(level, cx, cz) || getTile(level, cx, cz) !== TILE.FLOOR) return false;
  const fy = floorAt(level, cx, cz);
  const cy = ceilingAt(level, cx, cz);
  if (Math.abs(fy - floorY) > 0.48 || cy - fy < 1.75) return false;
  // Ikke land rett inni et solid, høyt møbel.
  for (const o of objectsAt(level, cx, cz)) {
    const def = OBJECTS[o.id];
    if (!def || def.flat || def.mount || (def.lift ?? 0) > 1.5 || def.size[1] < 0.45) continue;
    return false;
  }
  return true;
}

/**
 * Sjekker om spilleren står tett inntil og ser rett mot en låst/lukket dør eller én tynn innervegg
 * med trygt gulv på andre siden. Returnerer `{ x, z, floorY, kind: 'door' | 'wall' }` eller null.
 */
export function findGateStep(level, px, pz, floorY, yaw) {
  if (!level) return null;
  const dx = -Math.sin(yaw), dz = -Math.cos(yaw);
  const startX = Math.floor(px), startZ = Math.floor(pz);
  let barrier = null;

  for (let d = 0.35; d <= 1.2; d += 0.1) {
    const bx = Math.floor(px + dx * d), bz = Math.floor(pz + dz * d);
    if (bx === startX && bz === startZ) continue;
    if (!isInside(level, bx, bz)) return null;
    if (level.endDoor && bx === level.endDoor.x && bz === level.endDoor.z) return null;
    const t = getTile(level, bx, bz);
    if (t === TILE.DOOR) { barrier = { bx, bz, d, kind: 'door' }; break; }
    if (t === TILE.WALL) {
      if (level.meta[bz * level.w + bx] & 1) return null; // ikke gjennom yttervindu
      barrier = { bx, bz, d, kind: 'wall' };
      break;
    }
    if (t !== TILE.FLOOR) return null;
  }
  if (!barrier) return null;

  // Finn første trygge gulvrute rett på andre siden av barrieren (maks én rute tykk vegg/dør).
  for (let d = barrier.d + 0.55; d <= barrier.d + 1.65; d += 0.12) {
    const lx = Math.floor(px + dx * d), lz = Math.floor(pz + dz * d);
    if (lx === barrier.bx && lz === barrier.bz) continue;
    if (lx === startX && lz === startZ) continue;
    if (Math.abs(lx - barrier.bx) > 1 || Math.abs(lz - barrier.bz) > 1) return null;
    if (landingFree(level, lx, lz, floorY)) {
      return { x: lx + 0.5, z: lz + 0.5, floorY: floorAt(level, lx, lz), kind: barrier.kind };
    }
    if (getTile(level, lx, lz) === TILE.WALL) return null; // tykkere enn én rute
  }
  return null;
}
