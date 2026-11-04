// Lyskart (grafikkinnstillingen Lighting detail, world/lightmapper.js): lyset regnes i et rutenett av punkter på hver
// firkant – ca. hver 25. cm (DENSITY) – i stedet for bare i hjørnene, så skyggekanter, lyskjegler under lampene og
// mørke kroker blir skarpe. Hver firkant får sitt eget rektangel i et atlas; punktene i kanten ligger nøyaktig på
// firkantens kant (teksturkoordinatene går fra midten av første til midten av siste teksel), så naboflater regner
// de samme punktene og ingen skjøt synes, og atlaset trenger verken luft mellom rektanglene eller mipmaps. Lyset
// lagres som kvadratroten av verdien delt på RANGE i 8 biter (presist i mørket, der øyet ser forskjellene).
// Skyggen i krokene (world/edge-shade.js) følger fortsatt hjørnene og ganges inn i skyggeleggeren. Ren logikk.

export const LIGHTMAP = {
  DENSITY: 4, // teksler per meter
  MIN_DENSITY: 1.5, // så grovt før store rom gir opp å få plass
  MAX: 4096, // største atlas (bredde og høyde)
  BUDGET: 1.5e6, // høyst så mange teksler (ca. 5 µs hver): store nivåer får grovere lyskart i stedet for å vente lenge
  RANGE: 6, // lysstyrken som gir 255
};

/** Lysstyrken v (≥ 0) som byte, og tilbake (samme som skyggeleggeren: c² · RANGE). */
export const encode = (v) => Math.round(255 * Math.sqrt(Math.min(1, Math.max(0, v) / LIGHTMAP.RANGE)));
export const decode = (b) => (b / 255) ** 2 * LIGHTMAP.RANGE;

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const len = (v) => Math.hypot(v[0], v[1], v[2]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Hjørnene a, b, c, d i firkant q (fire hjørner etter hverandre i pos). */
export function corners(pos, q) {
  return [0, 1, 2, 3].map((k) => [pos[(q * 4 + k) * 3], pos[(q * 4 + k) * 3 + 1], pos[(q * 4 + k) * 3 + 2]]);
}

/** Normalen til firkanten (hjørnene mot klokken sett forfra, som MeshData.quad), også når den er en trekant (c = d). */
export function quadNormal([a, b, c, d]) {
  let n = cross(sub(b, a), sub(d, a));
  if (len(n) < 1e-9) n = cross(sub(c, b), sub(a, b));
  if (len(n) < 1e-9) n = cross(sub(c, a), sub(d, a));
  const l = len(n) || 1;
  return [n[0] / l, n[1] / l, n[2] / l];
}

/** Antall teksler [bredde, høyde] for firkanten: minst 2 × 2, ellers lengden langs a→b og a→d ganger tettheten. */
export function quadTexels([a, b, c, d], density) {
  const u = Math.max(len(sub(b, a)), len(sub(c, d)));
  const v = Math.max(len(sub(d, a)), len(sub(c, b)));
  return [Math.max(2, Math.round(u * density) + 1), Math.max(2, Math.round(v * density) + 1)];
}

/**
 * Hyllepakking: rektanglene sortert etter høyde, rad for rad i et atlas `width` bredt. Returnerer { width, height,
 * rects: [[x, y] per størrelse] } eller null når det blir høyere enn MAX.
 */
export function packAtlas(sizes, width) {
  const order = sizes.map((_, i) => i).sort((i, j) => sizes[j][1] - sizes[i][1]);
  const rects = new Array(sizes.length);
  let [x, y, row] = [0, 0, 0];
  for (const i of order) {
    const [w, h] = sizes[i];
    if (w > width) return null;
    if (x + w > width) [x, y, row] = [0, y + row, 0];
    rects[i] = [x, y];
    x += w;
    row = Math.max(row, h);
  }
  const height = Math.ceil((y + row) / 4) * 4;
  return height > LIGHTMAP.MAX ? null : { width, height, rects };
}

/**
 * Atlaset for alle firkantene (quads: lister med hjørner): tettheten senkes til de får plass. Returnerer
 * { density, width, height, sizes, rects } eller null (uten firkanter, eller for stort selv på det groveste).
 */
export function planAtlas(quads, density = LIGHTMAP.DENSITY) {
  if (!quads.length) return null;
  for (let d = density; d >= LIGHTMAP.MIN_DENSITY; d *= 0.8) {
    const sizes = quads.map((q) => quadTexels(q, d));
    const area = sizes.reduce((s, [w, h]) => s + w * h, 0);
    if (area > LIGHTMAP.BUDGET && d * 0.8 >= LIGHTMAP.MIN_DENSITY) continue;
    const width = Math.min(LIGHTMAP.MAX, Math.max(256, 2 ** Math.ceil(Math.log2(Math.sqrt(area * 1.2)))));
    const packed = packAtlas(sizes, width) ?? (width < LIGHTMAP.MAX ? packAtlas(sizes, width * 2) : null);
    if (packed) return { density: d, sizes, ...packed };
  }
  return null;
}

/** Teksturkoordinatene for hjørnene a, b, c, d i rektangelet (fra midten av første til midten av siste teksel). */
export function rectUv([x, y], [w, h], width, height) {
  const u0 = (x + 0.5) / width, u1 = (x + w - 0.5) / width;
  const v0 = (y + 0.5) / height, v1 = (y + h - 0.5) / height;
  return [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
}

/**
 * Regner lyset i alle tekslene i firkantens rektangel og skriver det i A (rgb + blinkegruppe 0) og B (gruppe 1–3).
 * sample(x, y, z, nx, ny, nz) → [r, g, b, f0, f1, f2, f3] (lysfeltet, world/lighting.js).
 */
export function bakeQuad(A, B, width, [x0, y0], [w, h], quad, sample) {
  const [a, b, c, d] = quad;
  const [nx, ny, nz] = quadNormal(quad);
  for (let j = 0; j < h; j++) {
    const t = j / (h - 1);
    for (let i = 0; i < w; i++) {
      const s = i / (w - 1);
      const k = [(1 - s) * (1 - t), s * (1 - t), s * t, (1 - s) * t];
      const p = [0, 1, 2].map((e) => a[e] * k[0] + b[e] * k[1] + c[e] * k[2] + d[e] * k[3]);
      const l = sample(p[0], p[1], p[2], nx, ny, nz);
      const o = ((y0 + j) * width + x0 + i) * 4;
      A[o] = encode(l[0]); A[o + 1] = encode(l[1]); A[o + 2] = encode(l[2]); A[o + 3] = encode(l[3]);
      B[o] = encode(l[4]); B[o + 1] = encode(l[5]); B[o + 2] = encode(l[6]); B[o + 3] = 255;
    }
  }
}
