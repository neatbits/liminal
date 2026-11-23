// Gjenstander der en del lyser av seg selv uten å ha et eget materiale i modellen (`glowFrom` i katalogen: den tente bordlampen,
// core/object-catalog-packs.js). Trekantene over en høyde i modellen (sentrert, bunnen i 0, før skaleringen) skilles ut som en egen
// del med `unlit` – skjermen lyser, foten tar lyset fra rommet. Lyset ut i rommet kommer fra `glow`/`glowAt` (core/objects.js).
// Resultatet bufres per modell, så materialene deles (world/objects.js materialFor).
import * as THREE from 'three';

const split = new WeakMap();
const WARM = new THREE.Color(1.35, 1.15, 0.8); // en tent skjerm er varmere og lysere enn stoffet i dagslys

/** Trekantene (indekser) i geometrien delt etter om midtpunktet ligger over `from`: [under, over]. */
export function splitAt(geometry, from) {
  const pos = geometry.attributes.position;
  const index = geometry.index ? geometry.index.array : Array.from({ length: pos.count }, (_, i) => i);
  const parts = [[], []];
  for (let t = 0; t + 2 < index.length; t += 3) {
    const [a, b, c] = [index[t], index[t + 1], index[t + 2]];
    const y = (pos.getY(a) + pos.getY(b) + pos.getY(c)) / 3;
    parts[y >= from ? 1 : 0].push(a, b, c);
  }
  return parts;
}

function withIndex(geometry, index) {
  const out = new THREE.BufferGeometry();
  for (const [name, attr] of Object.entries(geometry.attributes)) out.setAttribute(name, attr);
  out.setIndex(index);
  return out;
}

/** Delene med alt over `from` (m i modellen) som egne deler som lyser av seg selv. */
export function glowingParts(parts, from) {
  if (!split.has(parts)) split.set(parts, new Map());
  const byHeight = split.get(parts);
  if (!byHeight.has(from)) {
    byHeight.set(from, parts.flatMap((part) => {
      const [low, high] = splitAt(part.geometry, from);
      if (!high.length) return [part];
      const glow = { ...part, geometry: withIndex(part.geometry, high), unlit: true, color: part.color.clone().multiply(WARM) };
      return low.length ? [{ ...part, geometry: withIndex(part.geometry, low) }, glow] : [glow];
    }));
  }
  return byHeight.get(from);
}
