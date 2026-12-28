// Selection, copy/rotate/flip/paste, object inspector editing and eyedropper sampling. Pure logic.
import { LAYERS, TILE, LIGHT, inBounds } from './level.js';
import { STAIR_THROUGH } from './heights.js';
import { doorInfo } from './doors.js';
import { isEscalator, ESCALATOR_DOWN } from './escalators.js';
import { isRamp } from './ramps.js';
import { pillarInfo } from './pillars.js';
import { OBJECTS, MAX_OBJECTS, objectsAt } from './objects.js';
import { SCALE } from './object-scale.js';
import { TIPS } from './object-tip.js';
import { mirrorDir, mirrorCorner } from './mirror-edit.js';

function clampRect(level, rect) {
  const x0 = Math.max(0, Math.min(level.w - 1, Math.min(rect.x0, rect.x1)));
  const x1 = Math.max(0, Math.min(level.w - 1, Math.max(rect.x0, rect.x1)));
  const z0 = Math.max(0, Math.min(level.h - 1, Math.min(rect.z0, rect.z1)));
  const z1 = Math.max(0, Math.min(level.h - 1, Math.max(rect.z0, rect.z1)));
  return { x0, z0, x1, z1 };
}

function cloneObj(o, x, z, rot = o.rot, off = o.off) {
  const copy = { ...o, x, z, rot: rot & 3 };
  if (off) copy.off = [off[0], off[1]];
  else delete copy.off;
  return copy;
}

/** Copy all tile layers and objects inside rect into a standalone clipboard object. */
export function copyRegion(level, rect) {
  const { x0, z0, x1, z1 } = clampRect(level, rect);
  const w = x1 - x0 + 1;
  const h = z1 - z0 + 1;
  const layers = {};
  for (const key of LAYERS) {
    const src = level[key];
    const dst = new Uint8Array(w * h);
    for (let z = 0; z < h; z++) {
      for (let x = 0; x < w; x++) dst[z * w + x] = src[(z0 + z) * level.w + (x0 + x)];
    }
    layers[key] = dst;
  }
  const objects = (level.objects ?? [])
    .filter((o) => o.x >= x0 && o.x <= x1 && o.z >= z0 && o.z <= z1)
    .map((o) => cloneObj(o, o.x - x0, o.z - z0));
  return { w, h, layers, objects };
}

/** Rotate a clipboard 90 degrees clockwise (updates stair dirs, corners and object rotations). */
export function rotateClip(clip) {
  const nw = clip.h;
  const nh = clip.w;
  const layers = {};
  for (const key of LAYERS) layers[key] = new Uint8Array(nw * nh);
  for (let z = 0; z < clip.h; z++) {
    for (let x = 0; x < clip.w; x++) {
      const si = z * clip.w + x;
      const nx = clip.h - 1 - z;
      const nz = x;
      const di = nz * nw + nx;
      for (const key of LAYERS) layers[key][di] = clip.layers[key][si];
      if (layers.tiles[di] === TILE.STAIRS) {
        const m = layers.meta[di];
        layers.meta[di] = (m & ~3) | (((m & 3) + 1) & 3);
      }
      const c = layers.corners[di];
      if (c) {
        const kind = ((c - 1) >> 2) + 1;
        const k = ((c - 1) & 3);
        layers.corners[di] = (kind - 1) * 4 + ((k + 1) & 3) + 1;
      }
    }
  }
  const objects = clip.objects.map((o) => {
    const off = o.off ? [-o.off[1], o.off[0]] : undefined;
    return cloneObj(o, clip.h - 1 - o.z, o.x, (o.rot ?? 0) + 1, off);
  });
  return { w: nw, h: nh, layers, objects };
}

/** Flip a clipboard horizontally ('x') or vertically ('z'). */
export function flipClip(clip, axis) {
  const flipX = axis === 'x';
  const flipZ = axis === 'z';
  const { w, h } = clip;
  const layers = {};
  for (const key of LAYERS) layers[key] = new Uint8Array(w * h);
  for (let z = 0; z < h; z++) {
    for (let x = 0; x < w; x++) {
      const si = z * w + x;
      const nx = flipX ? w - 1 - x : x;
      const nz = flipZ ? h - 1 - z : z;
      const di = nz * w + nx;
      for (const key of LAYERS) layers[key][di] = clip.layers[key][si];
      if (layers.tiles[di] === TILE.STAIRS) {
        const m = layers.meta[di];
        layers.meta[di] = (m & ~3) | mirrorDir(m & 3, flipX, flipZ);
      }
      if (layers.corners[di]) layers.corners[di] = mirrorCorner(layers.corners[di], flipX, flipZ);
    }
  }
  const objects = clip.objects.map((o) => {
    const nx = flipX ? w - 1 - o.x : o.x;
    const nz = flipZ ? h - 1 - o.z : o.z;
    const off = o.off ? [flipX ? -o.off[0] : o.off[0], flipZ ? -o.off[1] : o.off[1]] : undefined;
    return cloneObj(o, nx, nz, mirrorDir(o.rot ?? 0, flipX, flipZ), off);
  });
  return { w, h, layers, objects };
}

/** Stamp a clipboard onto the level with its top-left corner at (ox, oz). */
export function pasteClip(level, clip, ox, oz) {
  let changed = 0;
  for (let z = 0; z < clip.h; z++) {
    for (let x = 0; x < clip.w; x++) {
      const tx = ox + x;
      const tz = oz + z;
      if (!inBounds(level, tx, tz)) continue;
      const si = z * clip.w + x;
      const di = tz * level.w + tx;
      for (const key of LAYERS) {
        if (level[key][di] !== clip.layers[key][si]) {
          level[key][di] = clip.layers[key][si];
          changed++;
        }
      }
    }
  }
  const x0 = ox, z0 = oz, x1 = ox + clip.w - 1, z1 = oz + clip.h - 1;
  const prev = level.objects ?? [];
  const kept = prev.filter((o) => o.x < x0 || o.x > x1 || o.z < z0 || o.z > z1);
  if (kept.length !== prev.length) changed += prev.length - kept.length;
  const added = [];
  for (const o of clip.objects) {
    if (kept.length + added.length >= MAX_OBJECTS) break;
    const tx = ox + o.x;
    const tz = oz + o.z;
    if (!inBounds(level, tx, tz)) continue;
    added.push(cloneObj(o, tx, tz));
    changed++;
  }
  if (kept.length !== prev.length || added.length) level.objects = [...kept, ...added];
  return changed;
}

/** Clear a selected rectangle back to solid walls and remove objects inside it. */
export function clearRegion(level, rect) {
  const { x0, z0, x1, z1 } = clampRect(level, rect);
  let changed = 0;
  for (let z = z0; z <= z1; z++) {
    for (let x = x0; x <= x1; x++) {
      const i = z * level.w + x;
      for (const key of LAYERS) {
        if (level[key][i] !== 0) {
          level[key][i] = 0;
          changed++;
        }
      }
    }
  }
  const prev = level.objects ?? [];
  const kept = prev.filter((o) => o.x < x0 || o.x > x1 || o.z < z0 || o.z > z1);
  if (kept.length !== prev.length) {
    changed += prev.length - kept.length;
    level.objects = kept;
  }
  return changed;
}

/** Edit or delete a placed object immutably (for the Object Inspector). */
export function editObjectAt(level, index, patch) {
  const prev = level.objects ?? [];
  if (index < 0 || index >= prev.length) return { ok: false, index: -1 };
  if (patch.delete) {
    level.objects = prev.filter((_, i) => i !== index);
    return { ok: true, index: -1 };
  }
  const cur = prev[index];
  const next = { ...cur };
  if (patch.rot !== undefined) next.rot = ((Math.trunc(patch.rot) % 4) + 4) % 4;
  if (patch.scale !== undefined) {
    const s = Math.max(SCALE.MIN, Math.min(SCALE.MAX, Math.round(Number(patch.scale) * 100) / 100));
    if (Math.abs(s - 1) < 1e-3) delete next.scale;
    else next.scale = s;
  }
  if (patch.tip !== undefined) {
    const tip = Math.max(0, Math.min(TIPS - 1, Math.trunc(patch.tip)));
    if (tip === 0) delete next.tip;
    else next.tip = tip;
  }
  level.objects = prev.map((o, i) => (i === index ? next : o));
  return { ok: true, index };
}

const LIGHT_TOOLS = { [LIGHT.ON]: 'light', [LIGHT.FLICKER]: 'flicker', [LIGHT.BROKEN]: 'broken' };

/** Eyedropper: inspect cell (x, z) and describe the tool + value to activate. */
export function sampleAt(level, x, z) {
  if (!inBounds(level, x, z)) return null;
  const i = z * level.w + x;
  const tile = level.tiles[i];
  const hits = objectsAt(level, x, z);
  if (hits.length) {
    const o = level.objects[hits[0]];
    return { tool: 'object', objectId: o.id, label: OBJECTS[o.id]?.label ?? o.id };
  }
  if (tile === TILE.WALL && (level.meta[i] & 1)) return { tool: 'window', label: 'Window' };
  if (tile === TILE.WALL && level.leds[i]) return { tool: 'led', ledColor: level.leds[i], label: 'LED strip' };
  if (tile === TILE.DOOR) {
    const d = doorInfo(level, x, z);
    return d?.state ? { tool: 'leaf', doorState: d.state, label: 'Door' } : { tool: 'door', label: 'Doorway' };
  }
  if (level.panels[i]) return { tool: 'panel', panelType: level.panels[i], label: 'Ceiling panel' };
  if (level.lights[i] !== LIGHT.NONE) return { tool: LIGHT_TOOLS[level.lights[i]] ?? 'light', label: 'Light' };
  if (tile === TILE.STAIRS) {
    if (isEscalator(level, x, z)) return { tool: 'escalator', escalatorDown: !!(level.meta[i] & ESCALATOR_DOWN), label: 'Escalator' };
    if (isRamp(level, x, z)) return { tool: 'ramp', label: 'Ramp' };
    if (level.meta[i] & STAIR_THROUGH) return { tool: 'stairwell', label: 'Stairs up' };
    return { tool: 'stairs', label: 'Stairs' };
  }
  if (level.decks[i]) return { tool: 'deck', zone: ['deck', level.decks[i] / 10], label: `Deck ${level.decks[i] / 10} m` };
  if (tile === TILE.FLOOR && level.floors[i]) return { tool: 'raise', zone: ['floor', level.floors[i] / 10], label: `Raise ${level.floors[i] / 10} m` };
  if (tile === TILE.FLOOR && level.finish[i]) return { tool: 'tiles', zone: ['finish', level.finish[i]], label: 'Floor finish' };
  if (tile === TILE.WATER) {
    return { tool: 'water', zone: level.depths[i] ? ['depth', level.depths[i] / 10] : null, label: 'Water' };
  }
  if (tile === TILE.PILLAR) {
    const p = pillarInfo(level, x, z);
    return { tool: 'pillar', pillarDiameter: Math.round(p.radius * 20) / 10, label: 'Pillar' };
  }
  if (tile === TILE.CRAWL) return { tool: 'crawl', label: 'Crawlway' };
  if (tile === TILE.FLOOR) {
    return { tool: 'floor', zone: level.ceilings[i] ? ['ceiling', level.ceilings[i] / 10] : null, label: 'Floor' };
  }
  return { tool: 'wall', label: 'Wall' };
}
