// To forbehandlinger for modeller som må beskjæres (scripts/models.mjs):
// - model.json `clip: { min: [x, y, z], max: [x, y, z] }` beholder bare trekantene med midtpunkt inni boksen (kildens enheter, før
//   `rotate`). Ståldøra (door_metal) har karmen i samme mesh som bladet – spillet har sin egen karm (world/doors.js), så bare bladet
//   beholdes; gjerdet (wooden_fence) er tre stolper lange, og én seksjon mellom to stolpemidter er det som går igjen langs kanten.
// - `reshade: true`: kilder som er «trekantsuppe» med flate normaler per trekant kan ikke forenkles (hjørnene smelter ikke sammen,
//   så alle kanter er låst). Normalene og uv-ene (modellen har ingen tekstur) fjernes før sammensmeltingen, og flate normaler regnes
//   ut igjen etter forenklingen (reshadeAfter).
import { unweld, normals, compactPrimitive } from '@gltf-transform/functions';

/** Fjerner trekantene med midtpunkt utenfor boksen. @returns antall trekanter som ble fjernet */
export function clipModel(doc, { min, max }) {
  let removed = 0;
  for (const node of doc.getRoot().listNodes()) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    const m = node.getWorldMatrix();
    for (const prim of mesh.listPrimitives()) {
      const pos = prim.getAttribute('POSITION');
      const index = prim.getIndices();
      const count = index ? index.getCount() : pos.getCount();
      const at = (k) => (index ? index.getScalar(k) : k);
      const world = (i) => {
        const v = pos.getElement(i, [0, 0, 0]);
        return [0, 1, 2].map((r) => m[r] * v[0] + m[4 + r] * v[1] + m[8 + r] * v[2] + m[12 + r]);
      };
      const keep = [];
      for (let k = 0; k < count; k += 3) {
        const tri = [at(k), at(k + 1), at(k + 2)];
        const c = tri.map(world).reduce((s, p) => s.map((v, i) => v + p[i] / 3), [0, 0, 0]);
        if (c.every((v, i) => v >= min[i] && v <= max[i])) keep.push(...tri);
        else removed++;
      }
      const array = pos.getCount() > 65535 ? new Uint32Array(keep) : new Uint16Array(keep);
      const out = doc.createAccessor().setType('SCALAR').setArray(array).setBuffer(pos.getBuffer());
      prim.setIndices(out);
      if (index && index.listParents().length <= 1) index.dispose();
      compactPrimitive(prim); // uten hjørnene som ikke brukes lenger: ellers regnes målene (og midten) med dem
    }
  }
  return removed;
}

/**
 * `squash: [[akse, fra, til, k], …]` (kildens enheter, før `rotate`): det som ligger mellom fra og til langs aksen (0 = x, 1 = y,
 * 2 = z) trykkes sammen til k av lengden, og alt bortenfor flyttes inntil. k = 0 klipper ut skiven og lukker gapet. Lange flater
 * (rammen på båndet, veggene i vogna) blir bare kortere, i stedet for å forsvinne som med `clip`. Røntgenbåndet (airport_security)
 * er rulleseksjonene trykket sammen; T-banevogna er kortere og smalere.
 */
export function squashModel(doc, list) {
  for (const node of doc.getRoot().listNodes()) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    const m = node.getWorldMatrix();
    const inv = invertAffine(m);
    for (const prim of mesh.listPrimitives()) {
      const pos = prim.getAttribute('POSITION').clone(); // delte hjørnelister flyttes ikke to ganger
      prim.setAttribute('POSITION', pos);
      for (let i = 0; i < pos.getCount(); i++) {
        const v = pos.getElement(i, [0, 0, 0]);
        const w = [0, 1, 2].map((r) => m[r] * v[0] + m[4 + r] * v[1] + m[8 + r] * v[2] + m[12 + r]);
        const moved = [...w]; // hver skive måles fra de opprinnelige koordinatene, så flere skiver på én akse ikke forskyver hverandre
        for (const [axis, from, to, k] of list) {
          const c = w[axis];
          moved[axis] -= c <= from ? 0 : (Math.min(c, to) - from) * (1 - k);
        }
        w.splice(0, 3, ...moved);
        pos.setElement(i, [0, 1, 2].map((r) => inv[r] * w[0] + inv[4 + r] * w[1] + inv[8 + r] * w[2] + inv[12 + r]));
      }
    }
  }
}

/** Den inverse av en affin 4 × 4-matrise (kolonnevis, som glTF). */
function invertAffine(m) {
  const [a, b, c, d, e, f, g, h, i] = [m[0], m[1], m[2], m[4], m[5], m[6], m[8], m[9], m[10]];
  const A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g;
  const det = a * A + b * B + c * C;
  const r = [A, -(b * i - c * h), b * f - c * e, B, a * i - c * g, -(a * f - c * d), C, -(a * h - b * g), a * e - b * d].map((v) => v / det);
  // r er kolonnevis 3 × 3: r[0..2] første kolonne
  const t = [m[12], m[13], m[14]];
  const out = [r[0], r[1], r[2], 0, r[3], r[4], r[5], 0, r[6], r[7], r[8], 0, 0, 0, 0, 1];
  for (let row = 0; row < 3; row++) out[12 + row] = -(out[row] * t[0] + out[4 + row] * t[1] + out[8 + row] * t[2]);
  return out;
}

/**
 * Før sammensmeltingen: uten normaler og uv-er (bare for materialer uten tekstur). mode 'uv' (skannede modeller med tekstur, sekken):
 * bare posisjonen og fargeteksturens uv-er blir igjen (tangentene, det andre uv-settet og de flate normalene holdt hver trekant for seg).
 */
export function reshadeBefore(doc, mode = true) {
  for (const mesh of doc.getRoot().listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const mat = prim.getMaterial();
      if (mode === 'uv') {
        mat?.setNormalTexture(null);
        for (const semantic of prim.listSemantics()) if (semantic !== 'POSITION' && semantic !== 'TEXCOORD_0') prim.setAttribute(semantic, null);
        continue;
      }
      if (mat?.getBaseColorTexture()) continue;
      // Uten fargetekstur betyr metall/ruhet- og normalteksturen lite her (lyset bakes), men uv-ene de trenger låser forenklingen
      // (stengene, listene og lampene i T-banevogna).
      mat?.setMetallicRoughnessTexture(null).setNormalTexture(null).setOcclusionTexture(null).setMetallicFactor(0).setRoughnessFactor(0.8);
      for (const semantic of prim.listSemantics()) if (semantic !== 'POSITION') prim.setAttribute(semantic, null);
    }
  }
}

/** Etter forenklingen: flate normaler igjen (hver trekant sine egne hjørner); med mode 'uv' glatte normaler over de sammensmeltede hjørnene. */
export async function reshadeAfter(doc, mode = true) {
  if (mode === 'uv') await doc.transform(normals({ overwrite: true }));
  else await doc.transform(unweld(), normals({ overwrite: true }));
}
