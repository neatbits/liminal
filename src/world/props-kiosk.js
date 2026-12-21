// Gatekjøkkenkiosken (bygget i koden, se props.js), bygget inn i veggen: 3 m bred og 1,5 m dyp, med sider og en front over
// åpningen i temaets egen vegg (tapet, fliser …, fra core/looks.js) helt opp til taket, så den ser ut som en del av bygget.
// Nøktern og brukt, som et gatekjøkken i et senter som har vært stengt lenge: aluminiumskant og hjørnebeskyttere i stål, et
// lysskilt med ujevnt lys, disk i slitt laminat og stål, og bak den gulnede fliser, lysrør, avtrekkshette, en menytavle der
// én rute kan ha sluknet, et glissent kjøleskap og frityr/grill. Ingen mat, ingen folk. Rullegitteret står oppe, halvveis nede
// eller nede på disken (med en lapp). Kiosken må stå mot en hel vegg (backWall i katalogen). Navnene er oppdiktet; ikonet
// passer til maten (props-kiosk-art.js, slitasjen i props-kiosk-wear.js).
import * as THREE from 'three';
import { box, parts } from './props-geo.js';
import { signTexture, counterTexture, menuTexture, fridgeTexture, sodaTexture, noteTexture } from './props-kiosk-art.js';
import { tileTexture, shutterTexture, steelTexture, scaleUv } from './props-kiosk-wear.js';
import { surfacesOf } from '../core/looks.js';
import { getTexture } from '../textures/index.js';

/** Kioskskilt: oppdiktede navn med egen (dempet) farge og et ikon. Skolen og sykehuset har sine egne. */
export const SIGNS = [
  { name: 'BURGER STOP', color: '#8e2f2a', icon: 'burger' },
  { name: 'PIZZA PLAZA', color: '#2b5281', icon: 'pizza' },
  { name: 'NOODLE BAR', color: '#a5612b', icon: 'noodles' },
  { name: 'HOT DOG HUT', color: '#3a6a47', icon: 'hotdog' },
  { name: 'FRIES & CO', color: '#94352c', icon: 'fries' },
];
export const THEME_SIGNS = {
  school: { name: 'CAFETERIA', color: '#34587c', icon: 'tray' },
  ward: { name: 'KIOSK', color: '#356f63', icon: 'coffee' },
};

export const KIOSK = { W: 3, D: 1.5, OPEN: 2.25, WALL: 0.14, LOW: 2.2, HIGH: 4 }; // OPEN: toppen av åpningen; LOW–HIGH: veggens høyde

/** Tilstandene (siste felt i nøkkelen): gitteret (state % 3: oppe, halvveis, nede) og om ett lysrør er dødt (state ≥ 3). */
export const KIOSK_STATES = 6;

/** Nøkkelen: kiosk:<skilt>:<tema>:<tapet>:<høyde i dm>:<tilstand>. Eldre nøkler gir Level 0, 2,6 m og åpen kiosk. */
function parse(key) {
  const [, sign = '0', theme = 'backrooms', look = '0', height = '26', state = '0'] = key.split(':');
  return { sign: THEME_SIGNS[sign] ?? SIGNS[Number(sign) || 0], theme, look: Number(look) || 0, height: Number(height) / 10, state: Number(state) || 0 };
}

/** Et fast frø fra nøkkelen, så hver variant har sin egen slitasje. */
function seedOf(key) {
  let h = 2166136261;
  for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

/** En del av veggen: UV-er i meter etter tapetets størrelse, og nok hjørner til det bakte lyset (som props-half-wall.js). */
function wall(w, h, d, x, y, z, size) {
  const g = new THREE.BoxGeometry(w, h, d, Math.max(1, Math.ceil(w * 3)), Math.max(1, Math.ceil(h * 3)), Math.max(1, Math.ceil(d * 3)));
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const side = Math.abs(n.getX(i)) > 0.5;
    const up = Math.abs(n.getY(i)) > 0.5;
    const u = side ? p.getZ(i) + z : p.getX(i) + x;
    const v = up ? p.getZ(i) + z : p.getY(i) + y;
    uv.setXY(i, u / size[0], v / size[1]);
  }
  g.translate(x, y, z);
  return g;
}

/** Et ark (lappen) som henger litt skjevt: dreid tilt om sin egen akse. */
function paper(x, y, z, tilt) {
  const g = new THREE.BoxGeometry(0.21, 0.297, 0.003);
  g.rotateZ(tilt);
  g.translate(x, y, z);
  return g;
}

export function kiosk(key) {
  const { sign, theme, look, height, state } = parse(key);
  const seed = seedOf(key);
  const shutter = state % 3, dim = state >= 3;
  const s = surfacesOf({ theme, look });
  const { W, D, WALL: T } = KIOSK;
  const zf = D / 2;
  const H = Math.min(KIOSK.HIGH, Math.max(KIOSK.LOW, height)); // helt opp til taket
  const OPEN = Math.min(KIOSK.OPEN, H - 0.12); // under lave tak blir åpningen litt lavere
  // Skiltet på veggen over åpningen når det er plass, ellers hengende innerst i toppen av åpningen.
  const above = H - OPEN >= 0.42;
  const [signY, signZ] = above ? [OPEN + Math.min((H - OPEN) / 2, 0.32), zf + 0.035] : [OPEN - 0.24, zf - 0.12];
  const inner = W - 2 * T;
  const back = -zf + 0.03;
  const size = s.wall.size ?? [2, 2];
  const base = s.base?.h ?? 0.08;
  const top = 1.08; // benkeplaten
  const gate = zf - T - 0.025; // gitterets plan, bak fronten (det hviler på benkeplaten når det er nede)
  const low = shutter === 2 ? top + 0.005 : shutter === 1 ? OPEN - 0.72 : OPEN - 0.05; // underkanten av gitteret
  const menuY = Math.max(1.6, OPEN - 0.48);
  const hoodY = OPEN - 0.17;
  const tubes = [box(1.2, 0.028, 0.028, 0, OPEN - 0.05, -0.32), box(1.2, 0.028, 0.028, 0, OPEN - 0.05, -0.2)];
  const shutterGeo = scaleUv(box(inner - 0.04, OPEN - low, 0.015, 0, (OPEN + low) / 2, gate), 1, (OPEN - low) / 0.6);
  const note = shutter === 2 ? { text: 'CLOSED', geo: paper(0.35, 1.55, gate + 0.01, -0.06) }
    : shutter === 1 ? { text: 'BACK IN 10 MIN', geo: paper(-0.75, 0.72, zf - 0.035, 0.05) } : null;
  return parts([
    // Veggen kiosken er bygget inn i: sidene og fronten over åpningen, i temaets tapet, og et lokk over (synes bare under høye tak).
    { color: s.wall.color ?? '#ffffff', map: getTexture(s.wall.tex),
      // Delene møtes kant i kant (fronten mellom sidene, alt under lokket): overlappende flater i samme plan flimret.
      geoms: [wall(T, H - 0.04, D, -W / 2 + T / 2, (H - 0.04) / 2, 0, size), wall(T, H - 0.04, D, W / 2 - T / 2, (H - 0.04) / 2, 0, size),
        wall(W - 2 * T, H - 0.04 - OPEN, T, 0, (H - 0.04 + OPEN) / 2, zf - T / 2, size), wall(W, 0.04, D, 0, H - 0.02, 0, size)] },
    // Gulvlist langs sidene, som på veggene ellers.
    { color: s.base?.color ?? '#827660', geoms: [box(0.02, base, D, -W / 2 - 0.01, base / 2, 0), box(0.02, base, D, W / 2 + 0.01, base / 2, 0)] },
    // Aluminiumskant rundt åpningen og hjørnebeskyttere i stål på veggens ytre hjørner.
    { color: '#9c9f9d', geoms: [box(0.04, OPEN, 0.03, -inner / 2 + 0.01, OPEN / 2, zf + 0.005), box(0.04, OPEN, 0.03, inner / 2 - 0.01, OPEN / 2, zf + 0.005),
      box(inner, 0.04, 0.03, 0, OPEN - 0.01, zf + 0.005)] },
    { color: '#b4b7b5', geoms: [-1, 1].flatMap((k) => [box(0.05, 1.25, 0.004, k * (W / 2 - 0.025), 0.1 + 0.625, zf + 0.002),
      box(0.004, 1.25, 0.05, k * (W / 2 + 0.002), 0.1 + 0.625, zf - 0.025)]) },
    // Inne: gulnede fliser med lyset fra taket malt inn (lyser av seg selv), himling, lysrør (ett kan være dødt) og flisgulv.
    { color: '#ffffff', map: tileTexture(18, 15, seed), unlit: true, geoms: [box(inner, OPEN, 0.04, 0, OPEN / 2, back)] },
    { color: '#ffffff', map: tileTexture(9, 15, seed + 1, 0.55), unlit: true,
      geoms: [box(0.02, OPEN, zf - T - back, -inner / 2 + 0.01, OPEN / 2, (zf - T + back) / 2), box(0.02, OPEN, zf - T - back, inner / 2 - 0.01, OPEN / 2, (zf - T + back) / 2)] },
    { color: '#c9cac3', unlit: true, geoms: [box(inner, 0.04, D - T, 0, OPEN + 0.02, -T / 2)] },
    { color: '#d4d4cc', geoms: [box(1.3, 0.05, 0.26, 0, OPEN - 0.025, -0.26)] },
    { color: '#f3f5ec', unlit: true, geoms: dim ? [tubes[0]] : tubes },
    ...(dim ? [{ color: '#7d7f7a', geoms: [tubes[1]] }] : []),
    { color: '#7b5446', geoms: [box(inner, 0.01, D - T - 0.02, 0, 0.005, -T / 2)] },
    { color: '#262624', geoms: [box(inner - 0.2, 0.012, 0.55, 0, 0.012, -0.1)] },
    // Menytavla (opplyst) og avtrekkshetta over frityren og grillen.
    { color: '#ffffff', map: menuTexture(sign, seed, seed % 5 < 2 ? seed % 3 : -1), unlit: true, geoms: [box(1.0, 0.4, 0.03, -0.15, menuY, back + 0.04)] },
    { color: '#252527', geoms: [box(1.06, 0.46, 0.02, -0.15, menuY, back + 0.025)] },
    { color: '#a3a7a6', map: steelTexture(seed + 2), geoms: [box(0.95, 0.3, 0.55, 0.86, hoodY, back + 0.3)] },
    { color: '#3b3d3c', geoms: [box(0.85, 0.01, 0.45, 0.86, hoodY - 0.155, back + 0.3)] },
    // Bakbenken i stål.
    { color: '#a7abaa', geoms: [box(inner - 0.06, 0.88, 0.5, 0, 0.44, back + 0.27)] },
    { color: '#ffffff', map: steelTexture(seed + 3), geoms: [box(inner - 0.04, 0.04, 0.55, 0, 0.9, back + 0.29)] },
    // Kjøleskap med glassdør (glissent, lyser svakt), brusautomat og frityr/grill på bakbenken.
    { color: '#c8cccd', geoms: [box(0.62, 1.95, 0.55, -1.0, 0.975, back + 0.3)] },
    { color: '#ffffff', map: fridgeTexture(seed), unlit: true, geoms: [box(0.52, 1.6, 0.02, -1.0, 1.05, back + 0.585)] },
    { color: '#ffffff', map: sodaTexture(seed), geoms: [box(0.42, 0.42, 0.3, 0.05, 1.13, back + 0.2)] },
    { color: '#8f9493', geoms: [box(0.5, 0.22, 0.42, 0.62, 1.03, back + 0.25), box(0.42, 0.04, 0.34, 0.62, 1.15, back + 0.25), box(0.46, 0.3, 0.42, 1.1, 1.07, back + 0.25)] },
    { color: '#1a1a19', geoms: [box(0.38, 0.02, 0.32, 1.1, 1.23, back + 0.25), box(0.36, 0.015, 0.28, 0.62, 1.175, back + 0.25)] },
    // Disken: front i slitt laminat med sparkeplate, benkeplate i børstet stål med kant, mørk sokkel.
    { color: '#ffffff', map: counterTexture(sign, seed), geoms: [box(inner, 0.95, 0.08, 0, 0.55, zf - 0.08)] },
    { color: '#ffffff', map: steelTexture(seed + 4), geoms: [box(inner + 0.02, 0.05, 0.6, 0, top - 0.025, zf - 0.25)] },
    { color: '#9a9d9c', overhang: true, geoms: [box(inner + 0.02, 0.06, 0.02, 0, top - 0.03, zf + 0.04)] },
    { color: '#252523', geoms: [box(inner, 0.1, 0.1, 0, 0.05, zf - 0.06)] },
    // På disken, bak gitterets plan: kasseapparat, serviettholder i stål og en stabel brett.
    { color: '#2a2a2c', geoms: [box(0.36, 0.1, 0.26, -0.8, top + 0.05, zf - 0.33), box(0.03, 0.14, 0.03, -0.8, top + 0.17, zf - 0.4), box(0.24, 0.13, 0.03, -0.8, top + 0.29, zf - 0.4)] },
    { color: '#a9adac', geoms: [box(0.1, 0.13, 0.12, 0.2, top + 0.065, zf - 0.28)] },
    { color: '#5b4a3a', geoms: [box(0.42, 0.06, 0.3, 1.0, top + 0.03, zf - 0.38)] },
    // Rullegitteret: skinner på sidene, lameller i stål ned til underkanten og en mørk bunnlist med lås.
    { color: '#8b8e8d', geoms: [box(0.03, OPEN, 0.05, -inner / 2 + 0.035, OPEN / 2, gate), box(0.03, OPEN, 0.05, inner / 2 - 0.035, OPEN / 2, gate)] },
    ...(shutter ? [{ color: '#ffffff', map: shutterTexture(seed), geoms: [shutterGeo] }] : []),
    { color: '#474948', geoms: [box(inner - 0.04, 0.05, 0.03, 0, low + 0.025, gate), box(0.06, 0.03, 0.02, -0.5, low + 0.02, gate + 0.02), box(0.06, 0.03, 0.02, 0.5, low + 0.02, gate + 0.02)] },
    ...(note ? [{ color: '#ffffff', map: noteTexture(note.text, seed), geoms: [note.geo] }] : []),
    // Det opplyste skiltet på veggen over åpningen, i en mørk ramme med kant.
    { color: '#ffffff', map: signTexture(sign, seed, dim), unlit: true, overhang: above, geoms: [box(1.9, 0.36, 0.05, 0, signY, signZ)] },
    { color: '#2c2d2f', overhang: above, geoms: [box(1.98, 0.44, 0.04, 0, signY, signZ - 0.03)] },
    { color: '#6f7270', overhang: above, geoms: [box(1.98, 0.02, 0.06, 0, signY + 0.22, signZ - 0.02), box(1.98, 0.02, 0.06, 0, signY - 0.22, signZ - 0.02)] },
  ]);
}
