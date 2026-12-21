// Betongbyen under broene i Noclip 39 og 79 (gen/overlook-city.js): fasaden på en blokk (towerface) og oppbygg på taket (rooftop),
// bygget av enkle former. Betongen i selve blokken er de hevede gulvene (world/surfaces.js); fasaden legger vinduer, balkonger,
// gesims og et trappetårn utenpå den. Noen vinduer lyser (unlit), de fleste er mørke.
//
// towerface: gjenstanden står i ruten foran midten av veggen, med forsiden ut fra blokken; alt er overhang, så den blir liggende slik
// den er bygget: x langs veggen (−L/2 … L/2), veggen i z = −0,5 (kanten av ruten), y fra bakken der gjenstanden står.
import * as THREE from 'three';
import { box, cylinder, parts } from './props-geo.js';
import { getTexture } from '../textures/index.js';

export const CITY = {
  STOREY: 3, // m mellom etasjene
  CONCRETE: '#e4e1d9', // ganges med betongteksturen (TEXTURE), som veggene i blokken
  TEXTURE: 'concreteWall',
  TILE: 2.5, // m: teksturen gjentar seg som på veggene (garasjetemaet, core/themes.js)
  DARK: '#2a2c2d', // inngangspartiet, dørene
  GLASS: '#14181b',
  // Varme lamper bak gardiner, et kaldt lysrør, en TV. Dempet: de lyser selv, og etterbehandlingen gjør dem lysere.
  LIT: ['#d89a4c', '#e6b475', '#c47a36', '#a9b6c4', '#5f7fb4'],
  STAIR: '#7d9488', // glassbyggesteinen i trappetårnet
  WARN: '#ff2a18', // varsellyset på taket
};

/**
 * Betongboks: delt opp omtrent hver 1,5 m, så det bakte lyset (world/objects.js) får punkter langs lange gesimser og brystninger,
 * med UV-er i meter etter flaten (teksturen i samme skala som veggen bak). Ellers som box() i props-geo.js.
 */
export function slab(w, h, d, x, y, z) {
  const seg = (v) => Math.max(1, Math.ceil(v / 1.5));
  const g = new THREE.BoxGeometry(w, h, d, seg(w), seg(h), seg(d));
  g.translate(x, y, z);
  return metreUV(g);
}

/** UV-er i meter, projisert langs flatens normal (også for sylindre). */
export function metreUV(g) {
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const [nx, ny] = [Math.abs(n.getX(i)), Math.abs(n.getY(i))];
    const [u, v] = ny > 0.7 ? [p.getX(i), p.getZ(i)] : nx > Math.abs(n.getZ(i)) ? [p.getZ(i), p.getY(i)] : [p.getX(i), p.getY(i)];
    uv.setXY(i, u / CITY.TILE, v / CITY.TILE);
  }
  return g;
}

/** Fast tilfeldig tall i [0, 1) for (seed, a, b). */
export function cityHash(seed, a, b = 0) {
  let h = (seed * 374761393 + a * 668265263 + b * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/**
 * Fasaden som tall fra nøkkelen: towerface:L:H:style:seed:lit:core:door:ground:back (H og door i desimeter, lit i prosent, back i cm).
 * ground 1: står på gaten (inngangsparti nederst); 0: den øvre, tilbaketrukne delen av en blokk (vinduer helt ned).
 * back: veggen bak, fra midten av gjenstanden: 50 foran en blokk (kanten av ruten); 13 foran en ekte vegg, der gjenstanden er skjøvet inntil den.
 */
export function faceSpec(key) {
  const [, L = 5, H = 120, style = 0, seed = 1, lit = 20, core = -99, door = 0, ground = 1, back = 50] = key.split(':').map(Number);
  return { L: Math.max(3, L), H: Math.max(30, H) / 10, style, seed, lit: lit / 100, core, door: door / 10, ground: ground !== 0, back: back / 100 };
}

/** Hvilket lys et vindu har: null (mørkt) eller en farge. */
function windowLight(spec, col, storey) {
  if (cityHash(spec.seed, col * 31 + 7, storey) >= spec.lit) return null;
  const r = cityHash(spec.seed, col * 17 + 3, storey * 5 + 1);
  return CITY.LIT[r < 0.4 ? 0 : r < 0.68 ? 1 : r < 0.86 ? 2 : r < 0.94 ? 3 : 4];
}

/** Bygger fasaden: [{ color, geoms, unlit }] før de slås sammen (props-geo.js parts). */
export function facadeGroups(spec) {
  const { L, H, style, core } = spec;
  const S = CITY.STOREY;
  const back = -spec.back; // veggen
  const storeys = Math.max(1, Math.floor((H - 0.8) / S));
  const concrete = [];
  const dark = [];
  const glass = [];
  const lit = new Map(); // farge → geometrier
  const stair = [];
  const glow = (color, g) => (lit.get(color) ?? lit.set(color, []).get(color)).push(g);
  const xOf = (c) => -L / 2 + c + 0.5; // midten av kolonne c (én meter)
  const inCore = (c) => core > -50 && Math.abs(c - core) <= 1;
  const corner = (c) => c === 0 || c === L - 1;

  // Gesimsen øverst og brystningen rundt taket (står på takkanten, bak veggen). Foran en ekte vegg (back under 0,5) er det ikke noe
  // tak: brystningen ville stått inne i veggen med forsiden i veggflaten (z-fighting).
  // Hjørnene: fasadene rundt en blokk vender alle utover, så i hvert hjørne møter +x-enden av én fasade −x-enden av den neste.
  // Gesimsen går 0,34 forbi +x-enden og fyller hjørnet (ellers et hull), brystningen stopper 0,22 før den (ellers lå to brystninger
  // oppå hverandre i hjørnet og flimret).
  // Langs en ekte vegg (back under 0,5) står fasadene kant i kant, uten hjørner: der går gesimsen bare fasaden ut.
  const block = spec.back >= 0.5;
  concrete.push(block ? slab(L + 0.34, 0.36, 0.34, 0.17, H - 0.18, back + 0.17) : slab(L, 0.36, 0.34, 0, H - 0.18, back + 0.17));
  if (block) concrete.push(slab(L - 0.22, 0.85, 0.22, -0.11, H + 0.425, back - 0.11));
  // Bakkeplanet: et mørkt, tilbaketrukket inngangsparti med en dør og et lys over den, og av og til en opplyst butikk.
  if (spec.ground && L >= 5) {
    dark.push(box(L - 2, 2.5, 0.03, 0, 1.25, back + 0.015));
    concrete.push(slab(L - 2, 0.3, 0.6, 0, 2.65, back + 0.3)); // baldakinen
    const doorCol = core > -50 ? core : Math.floor(L / 2);
    glow('#ffe2ae', box(0.5, 0.08, 0.2, xOf(doorCol), 2.46, back + 0.45));
    const shop = 1 + Math.floor(cityHash(spec.seed, 99) * (L - 2));
    if (cityHash(spec.seed, 98) < 0.45 && Math.abs(shop - doorCol) > 1) glow(CITY.LIT[1], box(1.6, 1.6, 0.02, xOf(shop), 1.15, back + 0.04));
  }

  const first = spec.ground ? 1 : 0;
  for (let k = first; k < storeys; k++) {
    const y = k * S;
    for (let c = 0; c < L; c++) {
      if (corner(c) || inCore(c)) continue;
      const x = xOf(c);
      const light = windowLight(spec, c, k);
      if (style === 0) {
        // Loggia: balkongplate og massiv brystning foran hvert vindu, skillevegger mellom leilighetene.
        concrete.push(slab(1, 0.18, 0.95, x, y + 0.09, back + 0.475), slab(1, 0.95, 0.12, x, y + 0.65, back + 0.89));
        const g = box(0.84, 1.7, 0.03, x, y + 1.3, back + 0.02);
        if (light) glow(light, g);
        else glass.push(g);
        if (c % 3 === 0) concrete.push(slab(0.12, S - 0.18, 0.95, x - 0.5, y + 0.18 + (S - 0.18) / 2, back + 0.475));
      } else if (style === 1) {
        // Punktvinduer: to vinduer og en pilar, med vannbrett og overdekning.
        if (c % 3 === 1) continue;
        const g = box(0.7, 1.45, 0.03, x, y + 1.55, back + 0.02);
        if (light) glow(light, g);
        else glass.push(g);
        concrete.push(slab(0.84, 0.07, 0.18, x, y + 0.8, back + 0.09), slab(0.84, 0.12, 0.24, x, y + 2.34, back + 0.12));
      } else {
        // Ribber: brystningsbånd i hver etasje og loddrette finner hele veien opp (finnene under).
        dark.push(box(1, 0.85, 0.05, x, y + 0.43, back + 0.025));
        const g = box(0.86, 1.75, 0.03, x, y + 1.78, back + 0.02);
        if (light) glow(light, g);
        else glass.push(g);
      }
    }
    if (style === 1) concrete.push(slab(L, 0.2, 0.06, 0, y, back + 0.03)); // etasjeskillet
  }
  if (style === 2) {
    const y0 = first * S;
    for (let c = 1; c < L; c++) if (!inCore(c) && !inCore(c - 1)) concrete.push(slab(0.12, H - y0 - 0.4, 0.42, -L / 2 + c, y0 + (H - y0 - 0.4) / 2, back + 0.21));
  }
  // Trappetårnet: en loddrett stripe av glassbyggestein; lyset står på i noen etasjer (tidsbryteren), og en dør ut på en gangbro.
  if (core > -50) {
    const x = xOf(core);
    // 3 cm smalere enn tre ruter: endene sto ellers i samme plan som siden og brystningen på gangbroen ut fra døren og flimret.
    concrete.push(slab(2.97, H - 0.4, 0.2, x, (H - 0.4) / 2, back + 0.1));
    for (let k = first; k < storeys; k++) {
      const y = k * S;
      if (spec.door && Math.abs(y + 0.2 - spec.door) < S) continue;
      const g = box(0.8, 2.4, 0.03, x, y + 1.4, back + 0.215);
      if (cityHash(spec.seed, 500 + k) < 0.55) stair.push(g);
      else glass.push(g);
    }
    if (spec.door) dark.push(box(1.3, 2.2, 0.03, x, spec.door + 1.1, back + 0.215));
  }
  return [
    { color: CITY.CONCRETE, concrete: true, geoms: concrete },
    { color: CITY.DARK, geoms: dark },
    { color: CITY.GLASS, geoms: glass },
    { color: CITY.STAIR, unlit: true, geoms: stair },
    ...[...lit].map(([color, geoms]) => ({ color, unlit: true, geoms })),
  ].filter((g) => g.geoms.length).map((g) => ({ ...g, overhang: true }));
}

/** Fasaden på en blokk (key: towerface:L:H:style:seed:lit:core:door, faceSpec). */
export function towerface(key) {
  const map = getTexture(CITY.TEXTURE);
  return parts(facadeGroups(faceSpec(key)).map((g) => (g.concrete ? { ...g, map } : g)));
}

/**
 * Oppbygg på taket (key: rooftop:<0–2>): et heismaskinrom med ventilasjon, en vanntank på bein eller en antennemast – alle med et
 * rødt varsellys øverst, som lyser gjennom tåken høyt over gatene.
 */
export function rooftop(key) {
  const v = Number(key.split(':')[1]) || 0;
  const kind = v === 3 ? 3 : v % 3;
  const concrete = [];
  const steel = [];
  const dark = [];
  let top;
  if (kind === 0) {
    concrete.push(slab(2.6, 2.4, 2.0, 0, 1.2, 0), slab(2.8, 0.15, 2.2, 0, 2.47, 0));
    dark.push(box(0.9, 1.9, 0.03, 0.6, 0.95, 1.01));
    steel.push(cylinder(0.18, 1.2, -0.8, 3.1, -0.5, 10), cylinder(0.04, 1.6, 0.9, 3.3, -0.6, 6));
    top = [0.9, 4.15, -0.6];
  } else if (kind === 1) {
    for (const [x, z] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) steel.push(box(0.12, 1.4, 0.12, x, 0.7, z));
    concrete.push(metreUV(cylinder(1.15, 1.9, 0, 2.35, 0, 18)), metreUV(cylinder(1.2, 0.12, 0, 3.36, 0, 18)));
    steel.push(box(0.5, 0.1, 0.06, 0, 1.0, 1.2), cylinder(0.035, 1.0, 0, 3.9, 0, 6));
    top = [0, 4.45, 0];
  } else if (kind === 3) {
    // Lavt: en takluke med et lite trappehus og en luftehette, for tak like under taket i salen.
    concrete.push(slab(1.6, 1.4, 1.3, 0, 0.7, 0), slab(1.75, 0.12, 1.45, 0, 1.46, 0));
    dark.push(box(0.7, 1.15, 0.03, 0.3, 0.58, 0.66));
    steel.push(cylinder(0.12, 0.5, -0.55, 1.77, -0.35, 8));
    top = [0.45, 1.6, -0.35];
  } else {
    concrete.push(slab(1.2, 0.5, 1.2, 0, 0.25, 0));
    steel.push(cylinder(0.07, 6.5, 0, 3.75, 0, 8), box(1.4, 0.06, 0.06, 0, 4.5, 0), box(1.0, 0.06, 0.06, 0, 5.6, 0), box(0.06, 0.06, 0.9, 0, 6.3, 0));
    top = [0, 7.1, 0];
  }
  return parts([
    { color: CITY.CONCRETE, map: getTexture(CITY.TEXTURE), geoms: concrete },
    { color: '#4a4e50', geoms: steel },
    ...(dark.length ? [{ color: CITY.DARK, geoms: dark }] : []),
    { color: CITY.WARN, unlit: true, geoms: [box(0.16, 0.16, 0.16, ...top)] },
  ]);
}

/**
 * Gitteret øverst i trappene i undergangen (Noclip 44, gen/city-underpass.js): en låst port av stål over hele trappebredden,
 * 2,3 m høy, med loddrette sprosser, tverrligger, to stolper og en kjetting med hengelås midt på. Forsiden mot +z (mot trappa).
 */
export function stairgate() {
  const W = 3.0, H = 2.3;
  const steel = [], dark = [];
  for (const x of [-W / 2 + 0.05, W / 2 - 0.05]) steel.push(box(0.1, H + 0.1, 0.1, x, (H + 0.1) / 2, 0)); // stolpene
  for (const y of [0.12, H / 2, H - 0.06]) steel.push(box(W - 0.1, 0.06, 0.05, 0, y, 0)); // tverrliggerne
  for (let x = -W / 2 + 0.2; x < W / 2 - 0.12; x += 0.14) steel.push(cylinder(0.012, H - 0.1, x, H / 2, 0, 6)); // sprossene
  for (let x = -W / 2 + 0.2; x < W / 2 - 0.12; x += 0.14) steel.push(box(0.03, 0.08, 0.03, x, H - 0.02, 0)); // spissene
  steel.push(box(0.06, H - 0.2, 0.06, 0, H / 2, 0.02)); // anslaget der de to fløyene møtes
  for (let k = 0; k < 7; k++) dark.push(box(0.05, 0.03, 0.02, -0.15 + k * 0.05, H / 2 + 0.05 + (k % 2) * 0.02, 0.05)); // kjettingen
  dark.push(box(0.07, 0.09, 0.035, 0.03, H / 2 - 0.05, 0.07)); // hengelåsen
  return parts([
    { color: '#3c4244', geoms: steel, finish: 'steel' },
    { color: '#8b8e86', geoms: dark, finish: 'steel' },
  ]);
}
