// Symmetry and straight-line helpers for the 2D editor. Pure logic (no DOM/Three.js).
import { inBounds } from './level.js';

const FLIP_X_DIR = [0, 3, 2, 1]; // N/E/S/W (stairs) and S/W/N/E (FACING) both swap 1 <-> 3
const FLIP_Z_DIR = [2, 1, 0, 3]; // both swap 0 <-> 2
const FLIP_X_CORNER = [1, 0, 3, 2]; // NW <-> NE, SE <-> SW
const FLIP_Z_CORNER = [3, 2, 1, 0]; // NW <-> SW, NE <-> SE

/** Mirror a 4-way facing or stair direction (0–3) across X and/or Z. */
export function mirrorDir(d, flipX = false, flipZ = false) {
  let out = d & 3;
  if (flipX) out = FLIP_X_DIR[out];
  if (flipZ) out = FLIP_Z_DIR[out];
  return out;
}

/** Mirror an encoded corner value (core/corners.js) across X and/or Z. */
export function mirrorCorner(v, flipX = false, flipZ = false) {
  if (!v) return 0;
  const kind = ((v - 1) >> 2) + 1;
  let k = (v - 1) & 3;
  if (flipX) k = FLIP_X_CORNER[k];
  if (flipZ) k = FLIP_Z_CORNER[k];
  return (kind - 1) * 4 + k + 1;
}

/** Unique in-bounds mirrored copies of cell (x, z) with { x, z, flipX, flipZ }. */
export function mirrorPoints(level, x, z, { mirrorX = false, mirrorZ = false } = {}) {
  const mx = level.w - 1 - x;
  const mz = level.h - 1 - z;
  const raw = [[x, z, false, false]];
  if (mirrorX) raw.push([mx, z, true, false]);
  if (mirrorZ) raw.push([x, mz, false, true]);
  if (mirrorX && mirrorZ) raw.push([mx, mz, true, true]);
  const seen = new Set();
  const out = [];
  for (const [px, pz, flipX, flipZ] of raw) {
    if (!inBounds(level, px, pz)) continue;
    const key = pz * level.w + px;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ x: px, z: pz, flipX, flipZ });
  }
  return out;
}

/** Unique mirrored copies of a normalized rect { x0, z0, x1, z1 }. */
export function mirrorRects(level, rect, { mirrorX = false, mirrorZ = false } = {}) {
  const { x0, z0, x1, z1 } = rect;
  const fx = (r) => ({ x0: level.w - 1 - r.x1, z0: r.z0, x1: level.w - 1 - r.x0, z1: r.z1 });
  const fz = (r) => ({ x0: r.x0, z0: level.h - 1 - r.z1, x1: r.x1, z1: level.h - 1 - r.z0 });
  const raw = [rect];
  if (mirrorX) raw.push(fx(rect));
  if (mirrorZ) raw.push(fz(rect));
  if (mirrorX && mirrorZ) raw.push(fz(fx(rect)));
  const seen = new Set();
  const out = [];
  for (const r of raw) {
    const key = `${r.x0},${r.z0},${r.x1},${r.z1}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(r);
  }
  return out;
}

/** Snap cell to the closest horizontal or vertical line from anchor (Shift+drag). */
export function snapLine(anchor, cell) {
  const dx = Math.abs(cell[0] - anchor[0]);
  const dz = Math.abs(cell[1] - anchor[1]);
  return dx >= dz ? [cell[0], anchor[1]] : [anchor[0], cell[1]];
}
