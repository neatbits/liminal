// model.json `gray: v`: fargeteksturene blir grå, med middelverdien (medianen av lysheten) løftet eller senket til v (0–1, sRGB).
// Dørbladene (core/door-models.js) farges av temaet i spillet (tint): den lilla fyllingsdøra (door_classic) blir hvit, krem eller
// mørkt tre, og standarddøra (door_standard) mister det rosa skjæret. Strukturen (fyllinger, treverk, slitasje) beholdes.
import sharp from 'sharp';

export async function grayTextures(doc, target) {
  const done = new Set();
  for (const m of doc.getRoot().listMaterials()) {
    const tex = m.getBaseColorTexture();
    if (!tex || done.has(tex)) continue;
    done.add(tex);
    const { data, info } = await sharp(tex.getImage()).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const lum = new Float32Array(info.width * info.height);
    const seen = [];
    for (let i = 0; i < lum.length; i++) {
      lum[i] = (0.2126 * data[i * 4] + 0.7152 * data[i * 4 + 1] + 0.0722 * data[i * 4 + 2]) / 255;
      if (data[i * 4 + 3] > 8 && lum[i] > 0.04) seen.push(lum[i]); // ikke de tomme (svarte) feltene mellom uv-øyene
    }
    seen.sort((a, b) => a - b);
    const median = seen[Math.floor(seen.length / 2)] || 0.5;
    const gain = target / median;
    const out = Buffer.alloc(data.length);
    for (let i = 0; i < lum.length; i++) {
      const v = Math.round(Math.min(1, lum[i] * gain) * 255);
      out[i * 4] = out[i * 4 + 1] = out[i * 4 + 2] = v;
      out[i * 4 + 3] = data[i * 4 + 3];
    }
    tex.setImage(await sharp(out, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer()).setMimeType('image/png');
    m.setBaseColorFactor([1, 1, 1, m.getBaseColorFactor()[3]]);
  }
}
