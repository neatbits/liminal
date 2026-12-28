// Fri dykking i gåmodus (core/dive.js): kalles fra Walker.update.
// I dypt vann (≥ 1,7 m) dykker C / Ctrl (eller W mens man ser bratt ned) under vannflaten.
// Under vann svømmer man fritt i 3D mellom bassengbunnen og overflaten (Space opp, C/Ctrl ned,
// eller styr naturlig med blikket + W). Ingen tidsbegrensning.
import { WATER_SURFACE } from '../core/level.js';
import { groundAt, headAt } from '../core/heights.js';
import { inWater } from '../core/corners.js';
import { DIVE, canDiveAt, canSurfaceAt } from '../core/dive.js';
import { moveCircle } from '../world/collision.js';

const STROKE_DIST = 1.35; // m per rolig svømmetak under vann

/**
 * Håndterer dykking for en ramme. Returnerer `false` hvis spilleren ikke dykker (vanlig gange/svømming),
 * ellers fottrinn-/svømmelyd (`'water'` eller `null`) når spilleren er under vann.
 */
export function stepDive(w, dt, input, level) {
  if (w.seated) {
    w.diving = false;
    return false;
  }
  const canDive = canDiveAt(level, w.x, w.z, w.floorY);
  if (!w.diving) {
    const startDive = canDive && (input.diving || (input.forward > 0.5 && w.pitch < -0.52));
    if (!startDive) return false;
    const head = headAt(level, w.x, w.z, w.floorY);
    const floor = groundAt(level, w.x, w.z, w.floorY);
    w.diving = true;
    w.wantDown = w.down = false;
    w.low = 0;
    w.vy = 0;
    w.diveEye = Math.max(floor + DIVE.FLOOR_CLEAR, Math.min(DIVE.SUBMERGE_EYE, head - DIVE.HEAD_CLEAR));
    w.splash = 1.6;
  }

  let f = input.forward;
  let s = input.strafe;
  const len = Math.hypot(f, s);
  if (len > 1) { f /= len; s /= len; }

  const speed = (input.running ? DIVE.RUN : DIVE.SPEED) * (w.weary ?? 1);
  const sin = Math.sin(w.yaw);
  const cos = Math.cos(w.yaw);
  const horizScale = Math.cos(w.pitch * 0.65); // litt roligere fremover når man svømmer bratt opp/ned
  const tx = (-sin * f * horizScale + cos * s) * speed;
  const tz = (-cos * f * horizScale - sin * s) * speed;
  const k = Math.min(1, dt * 6);
  w.vx += (tx - w.vx) * k;
  w.vz += (tz - w.vz) * k;

  // Vertikal fart: blikkretning når man svømmer fremover + Space opp / C ned.
  let vTarget = f * Math.sin(w.pitch) * speed;
  if (input.jumping) vTarget = Math.max(vTarget, DIVE.VERT);
  if (input.diving) vTarget = Math.min(vTarget, -DIVE.VERT);
  w.vy += (vTarget - w.vy) * k;

  const px = w.x;
  const pz = w.z;
  const base = w.diveEye - DIVE.EYE_OFFSET;
  [w.x, w.z] = moveCircle(level, w.x, w.z, w.vx * dt, w.vz * dt, w.radius, 'dive', base, DIVE.BODY, w.carry);
  const movedH = Math.hypot(w.x - px, w.z - pz);

  const floor = groundAt(level, w.x, w.z, base);
  const head = headAt(level, w.x, w.z, base);
  const canUp = canSurfaceAt(level, w.x, w.z);
  const maxEye = canUp ? DIVE.SURFACE_EYE : Math.min(DIVE.SUBMERGE_EYE, head - DIVE.HEAD_CLEAR);
  const minEye = Math.min(maxEye, floor + DIVE.FLOOR_CLEAR);

  const prevY = w.diveEye;
  w.diveEye = Math.max(minEye, Math.min(maxEye, w.diveEye + w.vy * dt));
  if (w.diveEye <= minEye + 0.01 && w.vy < 0) w.vy = 0;
  if (w.diveEye >= maxEye - 0.01 && w.vy > 0) w.vy = 0;

  w.floorY = floor;
  const moved = Math.hypot(movedH, w.diveEye - prevY);
  w.distance += moved;
  if (w.visited) {
    const i = Math.floor(w.z) * level.w + Math.floor(w.x);
    if (i >= 0 && i < w.visited.length) w.visited[i] = 1;
  }

  // Opp til overflaten igjen: enten ved å stige opp der overflaten er fri, eller når man svømmer inn på grunt vann.
  const shallow = !inWater(level, w.x, w.z) || floor > WATER_SURFACE - 0.85;
  if (canUp && (shallow || (w.diveEye >= DIVE.SURFACE_EYE - 0.04 && (w.vy >= -0.05 || input.jumping)))) {
    w.diving = false;
    w.vy = 0;
    if (!shallow) w.splash = 0.9;
    return null;
  }

  const before = Math.floor(w.stepPhase);
  w.stepPhase += moved / STROKE_DIST;
  return Math.floor(w.stepPhase) !== before ? 'water' : null;
}
