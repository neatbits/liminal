// Gjenstander i en annen størrelse (o.scale): kjempemøblene og dukkehuset (spesialrommene i gen/special-rooms-scale.js), og den
// høye under et lavt tak (gen/story.js). Størrelsen ganges inn i posituren (utstrekning, høyden på veggen, flatene oppå), i
// kollisjonen og i 3D. o.legs: en stor gjenstand man kan gå under – bare beina og bordplaten stenger ('corners': fire bein,
// 'center': én fot i midten). Ren logikk.
import { OBJECTS } from './object-catalog.js';

/** Lovlige størrelser fra en fil. */
export const SCALE = { MIN: 0.2, MAX: 3 };
const LEGS = ['corners', 'center'];

export const scaleOf = (o) => o?.scale ?? 1;

/** Utstrekningen [w, h, d] med størrelsen. */
export function objectSize(o) {
  const size = OBJECTS[o.id].size;
  const k = scaleOf(o);
  return k === 1 ? size : size.map((v) => v * k);
}

/** Høyden på flaten oppå (surface) med størrelsen, eller 0. */
export const surfaceOf = (o) => (OBJECTS[o.id]?.surface ?? 0) * scaleOf(o);

/**
 * Det som stenger av en gjenstand med bein (o.legs), som [{ box, bottom, top }]: beina hele veien opp, og platen øverst
 * (0,06 m × størrelsen tykk) – under den er det fritt. p: posituren (x, y, z, w, d, h).
 */
export function legColliders(p, legs, k) {
  const leg = 0.07 * k;
  const plate = 0.06 * k;
  const [x0, z0, x1, z1] = [p.x - p.w / 2, p.z - p.d / 2, p.x + p.w / 2, p.z + p.d / 2];
  const top = p.y + p.h;
  const post = (cx, cz) => ({ box: [cx - leg / 2, cz - leg / 2, cx + leg / 2, cz + leg / 2], bottom: p.y, top });
  const inset = 0.06 * k;
  const posts = legs === 'center' ? [post(p.x, p.z)]
    : [[x0 + inset, z0 + inset], [x1 - inset, z0 + inset], [x0 + inset, z1 - inset], [x1 - inset, z1 - inset]].map(([cx, cz]) => post(cx, cz));
  return [...posts, { box: [x0, z0, x1, z1], bottom: top - plate, top }];
}

/** o.scale og o.legs fra en fil: gyldige verdier, ellers utelatt. */
export function scaleFromJSON(o) {
  const out = {};
  const s = Number(o?.scale);
  if (Number.isFinite(s) && s >= SCALE.MIN && s <= SCALE.MAX && Math.abs(s - 1) > 1e-3) out.scale = Math.round(s * 1000) / 1000;
  if (LEGS.includes(o?.legs)) out.legs = o.legs;
  return out;
}
