// Budsjettet for modellene (scripts/models.mjs): spillet er et program som laster filene lokalt, så det er ikke filstørrelsen som teller,
// men trekantene (lyset bakes per hjørne, world/objects.js) og teksturenes størrelse (videominnet følger pikslene). Hjelpere for testene.
import { readFileSync } from 'node:fs';

export const MODEL_BUDGET = { TEXTURE: 1024, TRIANGLES: 22000 }; // største tekstur (px; fyret har 2048, satt i model.json) og trekanter

/** Bredde og høyde på et bilde (WebP, PNG eller JPEG) fra bytene, eller null. */
export function imageSize(b) {
  if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') {
    const kind = b.toString('ascii', 12, 16);
    if (kind === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
    if (kind === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
    if (kind === 'VP8L') {
      const bits = b.readUInt32LE(21);
      return [1 + (bits & 0x3fff), 1 + ((bits >> 14) & 0x3fff)];
    }
    return null;
  }
  if (b.readUInt32BE(0) === 0x89504e47) return [b.readUInt32BE(16), b.readUInt32BE(20)];
  if (b[0] === 0xff && b[1] === 0xd8) {
    for (let i = 2; i + 9 < b.length; ) {
      if (b[i] !== 0xff) return null;
      const marker = b[i + 1], len = b.readUInt16BE(i + 2);
      if (marker >= 0xc0 && marker <= 0xc3) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
      i += 2 + len;
    }
  }
  return null;
}

/** { triangles, textures: [[w, h], …] } for en .glb. */
export function glbBudget(file) {
  const data = readFileSync(file);
  const jsonLength = data.readUInt32LE(12);
  const gltf = JSON.parse(data.subarray(20, 20 + jsonLength).toString());
  const bin = data.subarray(20 + jsonLength + 8);
  const triangles = gltf.meshes.flatMap((m) => m.primitives).reduce((n, p) => n + gltf.accessors[p.indices ?? p.attributes.POSITION].count / 3, 0);
  const textures = (gltf.images ?? []).map((img) => {
    const view = gltf.bufferViews[img.bufferView];
    return imageSize(bin.subarray(view.byteOffset ?? 0, (view.byteOffset ?? 0) + view.byteLength));
  });
  return { gltf, triangles, textures };
}
