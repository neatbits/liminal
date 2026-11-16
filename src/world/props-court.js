// Baneoppmerkingen på idrettsgulvet i gymsalen (courtlines, core/court.js måler gulvet): en basketballbane med malte
// felt under kurvene, og en volleyballbane i rødt oppå når salen har plass. Målene skaleres ned til salen. Linjene er flate
// striper delt i biter på under en meter, så lyset (bakt per hjørne) følger gulvet. Banen har full størrelse (28 × 15 m) når salen
// har plass, med fri sone rundt. Alt er overhang: gjenstanden blir
// liggende der den er bygget (world/objects.js center), med midten av gulvet (dx, dz) fra midten av ruten.
import * as THREE from 'three';
import { parts } from './props-geo.js';
import { courtSize, RIM_IN } from '../core/court.js';

const LW = 0.05; // m: linjebredden
// Høyden over gulvet (alle tegnes foran gulvet som decal): malingen under, så linjene, så volleyballinjene øverst.
const Y = { paint: 0.001, lines: 0.002, volley: 0.003 };

export const COURT_LOOK = [
  { lines: '#f2efe6', paint: '#a8452f', volley: '#d9442f' }, // hvite linjer, teglrødt felt
  { lines: '#1e1d1b', paint: '#4a7ab4', volley: '#d9442f' }, // sorte linjer, blått felt
  { lines: '#f2efe6', paint: '#3f8a63', volley: '#d9442f' }, // hvite linjer, grønt felt
];

/** En stripe fra (x0, z0) til (x1, z1), forlenget en halv bredde i hver ende så hjørnene blir hele. */
function strip(x0, z0, x1, z1, y, w = LW) {
  const len = Math.hypot(x1 - x0, z1 - z0);
  const g = new THREE.PlaneGeometry(len + w, w, Math.max(1, Math.ceil(len)), 1).rotateX(-Math.PI / 2);
  g.rotateY(-Math.atan2(z1 - z0, x1 - x0));
  return g.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
}

/** En bue med radius r om (cx, cz) fra vinkel a0 til a1 (målt fra +x mot +z). */
function arc(cx, cz, r, a0, a1, y) {
  const segs = Math.max(8, Math.ceil((r * (a1 - a0)) / 0.3));
  return new THREE.RingGeometry(r - LW / 2, r + LW / 2, segs, 1, -a1, a1 - a0).rotateX(-Math.PI / 2).translate(cx, y, cz);
}

/** Et fylt rektangel mellom x0..x1 og z0..z1. */
function fill(x0, z0, x1, z1, y) {
  const [w, d] = [Math.abs(x1 - x0), Math.abs(z1 - z0)];
  const g = new THREE.PlaneGeometry(w, d, Math.max(1, Math.ceil(w)), Math.max(1, Math.ceil(d))).rotateX(-Math.PI / 2);
  return g.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
}

const rect = (hl, hw, y) => [strip(-hl, -hw, hl, -hw, y), strip(hl, -hw, hl, hw, y), strip(hl, hw, -hl, hw, y), strip(-hl, hw, -hl, -hw, y)];

/** Basketballbanen (28 × 15 m i full størrelse) innenfor ±hl × ±hw: linjene og de malte feltene under kurvene. */
function basketball(hl, hw, s, keys) {
  const y = Y.lines;
  const lines = [...rect(hl, hw, y), strip(0, -hw, 0, hw, y), arc(0, 0, Math.max(0.9, 1.8 * s), 0, 2 * Math.PI, y)];
  const paint = [];
  if (!keys) return { lines, paint }; // for lite til mer enn midtsirkelen
  const [kw, kd, ft, R, rim] = [4.9 * s, 5.8 * s, 1.8 * s, 6.75 * s, RIM_IN * s];
  for (const side of [-1, 1]) {
    const base = side * hl;
    const top = base - side * kd; // frikastlinjen
    const toward = side > 0 ? Math.PI : 0; // mot midten av banen
    lines.push(strip(top, -kw / 2, top, kw / 2, y), strip(base, -kw / 2, top, -kw / 2, y), strip(base, kw / 2, top, kw / 2, y));
    lines.push(arc(top, 0, ft, toward - Math.PI / 2, toward + Math.PI / 2, y)); // frikastsirkelen, halvdelen mot midten
    paint.push(fill(base - side * LW / 2, -kw / 2 + LW / 2, top + side * LW / 2, kw / 2 - LW / 2, Y.paint));
    // Trepoengsbuen om kurven; nær sidelinjene går den rett ut til baselinjen.
    const bx = base - side * rim;
    const edge = hw - 0.9 * s;
    const half = R <= edge ? Math.PI / 2 : Math.asin(edge / R);
    const zs = R * Math.sin(half);
    const xm = bx - side * R * Math.cos(half);
    lines.push(arc(bx, 0, R, toward - half, toward + half, y), strip(base, -zs, xm, -zs, y), strip(base, zs, xm, zs, y));
  }
  return { lines, paint };
}

/** Volleyballbanen (18 × 9 m) med angrepslinjene, eller ingenting når salen er for liten til at den ligner. Midtlinjen er felles. */
function volleyball(hl, hw) {
  const s = Math.min(1, (2 * hl) / 18, (2 * hw) / 9);
  if (s < 0.6) return [];
  const [vl, vw, y] = [9 * s, 4.5 * s, Y.volley];
  return [...rect(vl, vw, y), strip(-3 * s, -vw, -3 * s, vw, y), strip(3 * s, -vw, 3 * s, vw, y)];
}

/** key = 'courtlines:<L>:<W>:<2·dx>:<2·dz>:<farge>' (props.js propKey, mål fra core/court.js). */
export function courtlines(key) {
  const [, L, W, dx2, dz2, v] = key.split(':').map(Number);
  const { hl, hw, s, keys } = courtSize(L, W);
  const look = COURT_LOOK[(v || 0) % COURT_LOOK.length];
  const { lines, paint } = basketball(hl, hw, s, keys);
  const volley = volleyball(hl, hw);
  const groups = [{ color: look.lines, geoms: lines, overhang: true }];
  if (paint.length) groups.push({ color: look.paint, geoms: paint, overhang: true });
  if (volley.length) groups.push({ color: look.volley, geoms: volley, overhang: true });
  const out = parts(groups).map((p) => ({ ...p, decal: true }));
  for (const p of out) p.geometry.translate(dx2 / 2, 0, dz2 / 2);
  return out;
}
