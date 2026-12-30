// Færre deler per modell, så hver gjenstand blir færre tegnekall: deler med likt materiale slås
// sammen, teksturerte deler med ellers likt utseende deler et atlas (object-atlas.js), og rene
// fargedeler (uten tekstur) samles på en liten palett-tekstur med farger i lineært rom og
// nærmeste-filtrering – shaderen ganger tekstur med uColor (her 1), så fargen blir den samme som
// før. Resultatet bufres per modell; lyset bakes etterpå som før.
// Paletten er felles for alle modellene, så fargedeler fra ulike modeller kan dele materiale (sharedLook) og tegnes samlet.
// Alle delene får indeks: uten den holdes de utenfor samlingen (object-batches.js).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { atlasParts } from './object-atlas.js';
import { withIndex } from './props-geo.js';

const merged = new WeakMap();
export const hasMerged = (parts) => merged.has(parts);

const flags = (p) => [p.alphaTest, p.side, !!p.unlit, !!p.vinyl, !!p.decal, p.glass ?? 0, !!p.texAlpha, p.slide ?? 0].join();
/** Alt ved utseendet unntatt teksturene: deler med samme stil kan dele atlas. */
const style = (p) => `${p.color.r},${p.color.g},${p.color.b}|${flags(p)}`;

/** En ren fargedel: uten fargetekstur, og med samme overflate overalt (ingen ARM-tekstur, eller en på én piksel: props-geo.js finish). */
const isFlat = (p) => !p.map && (!p.arm || (p.arm.image?.width === 1 && p.arm.image.height === 1));

/** Det som gjør to deler ulike for shaderen (objects.js materialFor), unntatt fargen på fargedeler. */
function look(p) {
  if (isFlat(p)) return `flat|${p.arm?.uuid}|${flags(p)}`;
  return `${p.map?.uuid}|${p.arm?.uuid}|${style(p)}`;
}

/** Felles posisjon/normal/uv, alle med indeks (krav i mergeGeometries). */
function prepare(geometries) {
  return geometries.map((g) => {
    const out = new THREE.BufferGeometry();
    for (const name of ['position', 'normal', 'uv']) if (g.attributes[name]) out.setAttribute(name, g.attributes[name]);
    if (g.index) out.setIndex(g.index);
    return withIndex(out);
  });
}

function flatUV(geometry, slot) {
  const uv = new Float32Array(geometry.attributes.position.count * 2);
  const u = ((slot % PALETTE) + 0.5) / PALETTE, v = (Math.floor(slot / PALETTE) + 0.5) / PALETTE;
  for (let i = 0; i < uv.length; i += 2) [uv[i], uv[i + 1]] = [u, v];
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

const PALETTE = 64; // farger i hver retning: 4096 i alt (katalogen har noen hundre)
const slots = new Map(); // farge → plass i paletten
const palette = new THREE.DataTexture(new Float32Array(PALETTE * PALETTE * 4), PALETTE, PALETTE, THREE.RGBAFormat, THREE.FloatType);
palette.magFilter = palette.minFilter = THREE.NearestFilter;

/** Plassen til en farge i paletten (samme farge, samme plass), eller null når den er full. */
function slotOf({ r, g, b }) {
  const key = `${r},${g},${b}`;
  if (!slots.has(key)) {
    if (slots.size === PALETTE * PALETTE) return null;
    palette.image.data.set([r, g, b, 1], slots.size * 4);
    palette.needsUpdate = true;
    slots.set(key, slots.size);
  }
  return slots.get(key);
}

/** Nøkkelen til materialet når delen kan dele det med andre modeller (en fargedel på paletten, ikke farget om etterpå), ellers null. */
export function sharedLook(p) {
  const white = p.color.r === 1 && p.color.g === 1 && p.color.b === 1;
  return p.map === palette && white ? `${p.arm?.uuid}|${flags(p)}` : null;
}

function mergeGroup(group) {
  const at = isFlat(group[0]) ? group.map((p) => slotOf(p.color)) : null;
  if (at?.includes(null)) return group;
  const geometries = prepare(group.map((p) => p.geometry));
  if (at) geometries.forEach((g, i) => flatUV(g, at[i]));
  else if (geometries.some((g) => !g.attributes.uv)) return group;
  const geometry = geometries.length > 1 ? mergeGeometries(geometries) : geometries[0];
  if (!geometry) return group;
  return [{
    ...group[0],
    geometry,
    ...(at ? { map: palette, color: new THREE.Color(1, 1, 1) } : {}),
    overhang: group.every((p) => p.overhang), // brukes bare når modellen sentreres (før dette)
  }];
}

/** @param parts [{ geometry, map, arm, color, alphaTest, side, unlit?, vinyl? }] (sentrert) */
export function mergeParts(parts) {
  if (!merged.has(parts)) {
    const groups = new Map();
    for (const p of atlasParts(parts, style)) {
      const k = look(p);
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(p);
    }
    merged.set(parts, [...groups.values()].flatMap((g) => (g.length > 1 || (isFlat(g[0]) && !g[0].glass) ? mergeGroup(g) : g)));
    for (const p of merged.get(parts)) withIndex(p.geometry);
  }
  return merged.get(parts);
}
