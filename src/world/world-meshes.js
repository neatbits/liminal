// Den tunge, rene delen av en 3D-verden (world/build.js): alle flatene med bakt lys (gulv, vegger, tak, dører, rekkverk,
// rulletrapper, fontener, sklier, butikkfronter, vinduer, skilt) og vannet. Uten three.js-objekter og DOM, så den kan
// lages i en bakgrunnstråd (view3d/zone-worker.js) og sendes over uten kopiering (packMeshes). Ren logikk.
import { getTheme } from '../core/themes.js';
import { MeshData } from './mesher.js';
import { surfaceChunks } from './chunks.js';
import { collectLights, createLightField } from './lighting.js';
import { buildSurfaces } from './surfaces.js';
import { buildDoors } from './doors.js';
import { buildRailings } from './railings.js';
import { buildEscalators } from './escalators.js';
import { buildFountains } from './fountains.js';
import { buildMallRoof } from './mall-roof.js';
import { buildMallAtrium80s } from './mall-atrium80s.js';
import { buildHouseRoofs } from './house-roofs.js';
import { buildOutdoorGround } from './outdoor-ground.js';
import { buildOutdoorFence } from './outdoor-fence.js';
import { buildSlides } from './slides.js';
import { buildShopfronts } from './shopfronts.js';
import { addGlassWalls } from './glass-walls.js';
import { addCurvedBridges } from './curved-bridges.js';
import { addDiveTunnels } from './dive-tunnels.js';
import { buildWindows } from './windows.js';
import { buildWayfinding } from './wayfinding.js';
import { buildWaterData } from './water/geometry.js';
import { meadowCover } from './meadow-cover.js';

export const DEFAULT_DOOR = { frame: null, leaf: 'doorFlatCream', closet: null, knob: '#b9b3a6' };

/**
 * { meshes, waterData, cover } for rommet; waterData er null der det ikke er vann (ballbinger: temaet har `pit`), cover er
 * kartene til gresset i landskapet (world/meadow-cover.js), ellers null – laget etter flatene, så lyset er regnet ut alt.
 */
export function buildWorldMeshes(level, field = createLightField(level, getTheme(level.theme), collectLights(level))) {
  const theme = getTheme(level.theme);
  const surfaces = buildSurfaces(level, field);
  const meshes = {
    ...surfaces,
    ...buildDoors(level, { ...DEFAULT_DOOR, ...theme.door }, field),
    ...buildRailings(level, field),
    ...buildEscalators(level, field),
    ...buildFountains(level, field),
    ...buildMallRoof(level, field),
    ...buildMallAtrium80s(level, field),
    ...buildHouseRoofs(level, field),
    ...buildOutdoorGround(level, field),
    ...buildOutdoorFence(level, field),
    ...buildSlides(level, field),
    ...buildShopfronts(level, field, surfaces),
  };
  addGlassWalls(level, meshes.shopGlass);
  addCurvedBridges(level, meshes);
  addDiveTunnels(level, meshes);
  const panes = buildWindows(level, field);
  meshes.windowFrame = panes.frame;
  meshes.windowGlass = panes.glass;
  meshes.sunPatch = panes.sun;
  meshes.signs = buildWayfinding(level, field);
  return { meshes, waterData: theme.pit ? null : buildWaterData(level, field), cover: meadowCover(level, field) };
}

/** Deler de store flatene i biter (surfaceChunks) på forhånd, så build.js slipper det: { vertexCount, chunks }. */
export function presplit({ meshes, waterData, cover }) {
  const out = {};
  for (const [key, m] of Object.entries(meshes)) out[key] = m instanceof MeshData ? { vertexCount: m.vertexCount, chunks: surfaceChunks(m) } : m;
  return { meshes: out, waterData, cover };
}

const FLOATS = ['pos', 'uv', 'light', 'flick', 'ao', 'nrm', 'edge', 'depth'];
const isMesh = (v) => v instanceof MeshData || (v && typeof v === 'object' && 'vertexCount' in v && Array.isArray(v.pos));

/**
 * Gjør flatene om til data som kan sendes mellom tråder: hver MeshData (og vannet) blir typede arrayer, og bufferne legges
 * i `transfer` (de flyttes, ikke kopieres). Lysfeltet følger ikke med. Resultatet brukes som MeshData av build.js.
 */
export function packMeshes(value, transfer = []) {
  if (Array.isArray(value)) return value.map((v) => packMeshes(v, transfer));
  if (ArrayBuffer.isView(value)) { // ferdige typede arrayer (gresskartene): flyttes som de er
    transfer.push(value.buffer);
    return value;
  }
  if (isMesh(value)) {
    const out = { vertexCount: value.vertexCount };
    for (const key of [...FLOATS, 'index']) {
      if (!value[key]) continue;
      out[key] = key === 'index' ? Uint32Array.from(value[key]) : Float32Array.from(value[key]);
      transfer.push(out[key].buffer);
    }
    if (value.ring) out.ring = packMeshes(value.ring, transfer); // havet utenfor kartet (world/sea.js), med vannet
    if (value.bed) out.bed = value.bed; // og bunnen under det
    return out;
  }
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) if (k !== 'field') out[k] = packMeshes(v, transfer);
    return out;
  }
  return value;
}
