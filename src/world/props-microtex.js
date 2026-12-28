// Delte, sømløse 128 × 128 mikroteksturer og ARM-kart (ao, ruhet, metall) for alle prosedyrelle 3D-objekter
// (world/props-geo.js). Bruker ren THREE.DataTexture (ingen DOM/canvas), så de fungerer i både nettleser og Node-tester,
// og deles på tvers av alle deler med samme `finish` så batching i world/object-parts.js bevares.
import * as THREE from 'three';

const S = 128;

/** Deterministisk hash-støy i [0, 1) på et sømløst rutenett. */
function hash(x, y, seed) {
  const n = Math.imul((x & 127) + 374761393, 668265263) ^ Math.imul((y & 127) + 1274126177, 2246822519) ^ seed;
  return (((n ^ (n >>> 13)) * 1274126177) >>> 0) / 4294967296;
}

function makeTex(data, srgb) {
  const t = new THREE.DataTexture(data, S, S, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.needsUpdate = true;
  return t;
}

const cache = new Map();

/**
 * Returnerer { map, arm } for en overflate: 'chrome' | 'steel' | 'brass' | 'paint' | 'wood' | 'fabric' | 'matte'.
 * Albedo ligger i området 228–255 (nær hvit), så multiplisering med delens egen `color` bevarer nøyaktig fargetone
 * samtidig som glatte plastflater får naturlig korn, børsting, vev eller trefiber og variert ruhet.
 */
export function microSurface(name = 'matte') {
  const key = cache.has(name) ? name : (['chrome', 'steel', 'brass', 'paint', 'wood', 'fabric', 'matte'].includes(name) ? name : 'matte');
  if (cache.has(key)) return cache.get(key);

  const albedo = new Uint8Array(S * S * 4);
  const arm = new Uint8Array(S * S * 4);
  const metal = key === 'chrome' || key === 'steel' || key === 'brass' ? 255 : 0;
  const baseRough = { chrome: 0.18, steel: 0.32, brass: 0.28, paint: 0.42, wood: 0.62, fabric: 0.88, matte: 0.78 }[key];
  const seed = key.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 17);

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 4;
      const fine = hash(x, y, seed) - 0.5;
      const coarse = hash(x >> 2, y >> 2, seed + 91) - 0.5;
      let lum = 247;
      let rOff = 0;

      if (key === 'steel' || key === 'chrome' || key === 'brass') {
        // Fin retningsbestemt børsting langs X.
        const streak = hash(x >> 4, y, seed + 17) - 0.5;
        const amp = key === 'chrome' ? 6 : 14;
        lum = 246 + streak * amp + fine * 5;
        rOff = streak * 0.08 + fine * 0.03;
      } else if (key === 'wood') {
        // Fine treårer langs Y med myk bølge.
        const wave = Math.sin((x + Math.sin(y * 0.098) * 3.5) * 0.55) * 0.5;
        const fiber = hash(x, y >> 3, seed + 33) - 0.5;
        lum = 242 + wave * 12 + fiber * 16 + fine * 4;
        rOff = -wave * 0.06 + fiber * 0.08;
      } else if (key === 'fabric') {
        // Vevd tekstil-kryssmønster (renning og innslag).
        const weave = ((x & 1) ^ (y & 1)) ? 5 : -5;
        const thread = (hash(x >> 1, y, seed + 51) + hash(x, y >> 1, seed + 77) - 1) * 10;
        lum = 243 + weave + thread + coarse * 8;
        rOff = coarse * 0.06;
      } else if (key === 'paint') {
        // Diskret rullemalt appelsinhud / sateng-laminat.
        lum = 248 + coarse * 8 + fine * 6;
        rOff = coarse * 0.07 + fine * 0.04;
      } else {
        // Standard matt mikrokorn som bryter opp flate ensfargede primitiv-flater.
        lum = 247 + coarse * 9 + fine * 7;
        rOff = coarse * 0.07 + fine * 0.04;
      }

      const v = Math.max(212, Math.min(255, Math.round(lum)));
      const ao = Math.max(230, Math.min(255, Math.round(248 + coarse * 10)));
      const rough = Math.max(25, Math.min(248, Math.round((baseRough + rOff) * 255)));
      albedo[i] = albedo[i + 1] = albedo[i + 2] = v;
      albedo[i + 3] = 255;
      arm[i] = ao;
      arm[i + 1] = rough;
      arm[i + 2] = metal;
      arm[i + 3] = 255;
    }
  }

  const entry = { map: makeTex(albedo, true), arm: makeTex(arm, false) };
  cache.set(key, entry);
  return entry;
}
