// model.json `unfight` (i modellens enheter, f.eks. 0.06 for en modell i tommer ≈ 1,5 mm): flater fra to deler som ligger i samme
// plan, vender samme vei og overlapper (finer limt rett på skroget i tv_bench), flimrer om hverandre i dybdebufferen (z-fighting).
// Trekantene i den minste av de to delene – laget som skal synes – skyves ut langs normalen. Hjørner de deler med naboer følger med,
// så kanten blir en umerkelig skråning, ikke en glipe.
const EPS = 1e-3; // andel av modellens største mål: så nær hverandre regnes planene som like

const mul = (m, [x, y, z]) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
const area2 = (p) => { let s = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; s += p[i][0] * q[1] - q[0] * p[i][1]; } return s / 2; };
function clip(poly, A, B) {
  const out = [];
  const side = (p) => (B[0] - A[0]) * (p[1] - A[1]) - (B[1] - A[1]) * (p[0] - A[0]);
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length];
    const sp = side(p), sq = side(q);
    if (sp >= 0) out.push(p);
    if ((sp >= 0) !== (sq >= 0)) { const t = sp / (sp - sq); out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]); }
  }
  return out;
}

/**
 * model.json `sole`: trekanter som ligger flatt i modellens laveste plan (bunnen av bena) står rett i gulvet og flimrer mot det
 * ovenfra når materialet er tosidig. De synes aldri ellers, så de fjernes. Gir antall trekanter som ble fjernet.
 */
export function dropSole(doc) {
  const prims = [];
  let low = Infinity, size = 0;
  for (const node of doc.getRoot().listNodes()) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    const m = node.getWorldMatrix();
    for (const prim of mesh.listPrimitives()) {
      const pos = prim.getAttribute('POSITION'), idx = prim.getIndices();
      if (!pos || !idx || prim.getMode() !== 4) continue;
      const ys = [];
      for (let i = 0; i < pos.getCount(); i++) {
        const p = mul(m, pos.getElement(i, []));
        ys.push(p[1]);
        low = Math.min(low, p[1]);
        size = Math.max(size, ...p.map(Math.abs));
      }
      prims.push({ prim, idx, ys });
    }
  }
  const eps = 4 * EPS * size; // bena har ofte en avfaset fot: alt innenfor ~2 mm av gulvet
  let dropped = 0;
  for (const { prim, idx, ys } of prims) {
    const keep = [];
    for (let t = 0; t + 2 < idx.getCount(); t += 3) {
      const tri = [0, 1, 2].map((k) => idx.getScalar(t + k));
      if (tri.every((v) => ys[v] - low < eps)) dropped++;
      else keep.push(...tri);
    }
    if (keep.length === idx.getCount()) continue;
    const Array = idx.getArray().constructor;
    prim.setIndices(doc.createAccessor().setType('SCALAR').setArray(new Array(keep)).setBuffer(idx.getBuffer()));
  }
  return dropped;
}

/** Skyver de overlappende flatene ut; gir antall trekanter som ble flyttet. */
export function unfight(doc, nudge) {
  const parts = []; // { prim, m, tris: [{ pts, n, d, i: [a, b, c] }], area }
  let size = 0;
  for (const node of doc.getRoot().listNodes()) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    const m = node.getWorldMatrix();
    for (const prim of mesh.listPrimitives()) {
      const pos = prim.getAttribute('POSITION');
      if (!pos || prim.getMode() !== 4) continue;
      const P = (i) => mul(m, pos.getElement(i, []));
      const idx = prim.getIndices();
      const count = idx ? idx.getCount() : pos.getCount();
      const tris = [];
      let area = 0;
      for (let t = 0; t + 2 < count; t += 3) {
        const i = [0, 1, 2].map((k) => (idx ? idx.getScalar(t + k) : t + k));
        const [a, b, c] = i.map(P);
        const u = b.map((x, k) => x - a[k]), w = c.map((x, k) => x - a[k]);
        const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
        const l = Math.hypot(...n);
        if (l < 1e-12) continue;
        area += l / 2;
        for (const p of [a, b, c]) size = Math.max(size, ...p.map(Math.abs));
        tris.push({ pts: [a, b, c], n: n.map((x) => x / l), i });
      }
      parts.push({ prim, m, pos, tris, area });
    }
  }
  const eps = EPS * size;
  const buckets = new Map();
  parts.forEach((part, pi) => part.tris.forEach((t) => {
    t.d = t.n[0] * t.pts[0][0] + t.n[1] * t.pts[0][1] + t.n[2] * t.pts[0][2];
    const k = `${t.n.map((x) => Math.round(x * 50)).join(',')}|${Math.round(t.d / eps)}`;
    (buckets.get(k) ?? buckets.set(k, []).get(k)).push([pi, t]);
  }));
  const moved = new Set();
  for (const [k, list0] of buckets) {
    const [nk, dk] = k.split('|');
    const list = [...list0, ...(buckets.get(`${nk}|${+dk + 1}`) ?? [])];
    if (list.length < 2) continue;
    const n = list[0][1].n, ax = Math.abs(n[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
    let u = [n[1] * ax[2] - n[2] * ax[1], n[2] * ax[0] - n[0] * ax[2], n[0] * ax[1] - n[1] * ax[0]];
    const ul = Math.hypot(...u);
    u = u.map((x) => x / ul);
    const w = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
    const flat = list.map(([pi, t]) => {
      const pts = t.pts.map((p) => [p[0] * u[0] + p[1] * u[1] + p[2] * u[2], p[0] * w[0] + p[1] * w[1] + p[2] * w[2]]);
      if (area2(pts) < 0) pts.reverse();
      return { pi, t, pts };
    });
    for (let a = 0; a < flat.length; a++) for (let b = a + 1; b < flat.length; b++) {
      const A = flat[a], B = flat[b];
      if (A.pi === B.pi || Math.abs(A.t.d - B.t.d) > eps || A.t.n[0] * B.t.n[0] + A.t.n[1] * B.t.n[1] + A.t.n[2] * B.t.n[2] < 0.999) continue;
      let poly = A.pts;
      for (let e = 0; e < 3 && poly.length; e++) poly = clip(poly, B.pts[e], B.pts[(e + 1) % 3]);
      if (poly.length < 3 || area2(poly) < eps * eps) continue;
      moved.add(parts[A.pi].area <= parts[B.pi].area ? A : B); // den minste delen er laget oppå
    }
  }
  // Forskyvningen per hjørne (i delens egne akser), summert over trekantene som flyttes.
  const shift = new Map(); // part → Map(vertex → [dx, dy, dz])
  for (const { pi, t } of moved) {
    const part = parts[pi];
    const map = shift.get(part) ?? shift.set(part, new Map()).get(part);
    for (const v of t.i) map.set(v, t.n);
  }
  for (const [part, map] of shift) {
    // Fra modellens akser til delens: den inverse av den lineære delen (rotasjon og jevn skala) er den transponerte delt på skala².
    const m = part.m;
    const s2 = m[0] * m[0] + m[1] * m[1] + m[2] * m[2];
    for (const [v, n] of map) {
      const local = [m[0] * n[0] + m[1] * n[1] + m[2] * n[2], m[4] * n[0] + m[5] * n[1] + m[6] * n[2], m[8] * n[0] + m[9] * n[1] + m[10] * n[2]];
      const p = part.pos.getElement(v, []);
      part.pos.setElement(v, p.map((x, k) => x + (local[k] * nudge) / s2));
    }
  }
  return moved.size;
}
