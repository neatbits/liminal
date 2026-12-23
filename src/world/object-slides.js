// Skyvedører i en modell der dørbladene ikke er egne deler (`slideDoors` i katalogen: T-banevogna, core/object-catalog-metro.js).
// Trekantene i hvert dørblad på den ene siden skilles ut som to egne deler – venstre og høyre blad for alle dørene – med `slide`
// (-1: glir mot -x, 1: mot +x), så den som styrer gjenstanden kan flytte dem (view3d/metro-ride.js). Målene er i meter i den
// ferdige gjenstanden (etter `scale`, sentrert, bunnen i 0), forsiden mot +z. Resultatet bufres per modell (som world/object-glow.js).
import * as THREE from 'three';

const split = new WeakMap();

/**
 * Hvilket dørblad trekanten med midtpunktet (x, y, z) (m) hører til: -1 venstre, 1 høyre, 0 ingen.
 * @param doors { at: [x, …] midten av dørene, half: halve døråpningen, from/to: høyden, side: -1 (mot -z) | 1, depth: hvor langt
 *   ut fra midten veggen begynner }
 */
export function leafOf(doors, x, y, z) {
  if (y < doors.from || y > doors.to || z * doors.side < doors.depth) return 0;
  if (doors.depthMax && z * doors.side > doors.depthMax) return 0;
  for (const d of doors.at) if (Math.abs(x - d) < doors.half) return x < d ? -1 : 1;
  return 0;
}

function withIndex(geometry, index) {
  const out = new THREE.BufferGeometry();
  for (const [name, attr] of Object.entries(geometry.attributes)) out.setAttribute(name, attr);
  out.setIndex(index);
  return out;
}

/** Delene med dørbladene skilt ut (`slide` på dem). s: skalaen fra modellen til meter. */
export function slidingParts(parts, doors, s) {
  if (parts.some((p) => p.slide)) return parts; // allerede skilt ut ved bygging (scripts/model-doors.mjs)
  if (split.has(parts)) return split.get(parts);
  const out = parts.flatMap((part) => {
    const g = part.geometry, pos = g.attributes.position;
    const index = g.index ? g.index.array : Array.from({ length: pos.count }, (_, i) => i);
    const groups = { [-1]: [], 0: [], 1: [] };
    for (let t = 0; t + 2 < index.length; t += 3) {
      const [a, b, c] = [index[t], index[t + 1], index[t + 2]];
      const mid = (get) => ((get.call(pos, a) + get.call(pos, b) + get.call(pos, c)) / 3) * s;
      groups[leafOf(doors, mid(pos.getX), mid(pos.getY), mid(pos.getZ))].push(a, b, c);
    }
    if (!groups[-1].length && !groups[1].length) return [part];
    return [0, -1, 1].filter((k) => groups[k].length)
      .map((k) => ({ ...part, geometry: withIndex(g, groups[k]), ...(k ? { slide: k } : {}) }));
  });
  split.set(parts, out);
  return out;
}
