// Gjenstandene på parkeringsplassen og snøfeltet (gen/empty-lot.js, gen/whiteout.js), bygget av enkle former: den høye
// parkeringslykten med to lyshoder (linsene lyser selv; lyset i rommet kommer fra `glow`/`glowAt` i katalogen, core/objects.js),
// oppmalte parkeringsfelt og et busskur. Forsiden mot +z, bunnen i y = 0.
import { box, cylinder, parts } from './props-geo.js';

export const STALL = { W: 2.5, D: 5, LINE: 0.1 }; // m: et parkeringsfelt og linjebredden

/** Parkeringslykten: stolpe på en betongsokkel, en tverrarm øverst og et flatt lyshode i hver ende. */
export function lotlamp() {
  const top = 6.5;
  const heads = [-1.05, 1.05];
  return parts([
    { color: '#8d8e8a', geoms: [box(0.42, 0.5, 0.42, 0, 0.25, 0)] }, // sokkelen
    { color: '#4b4f52', geoms: [cylinder(0.08, top - 0.5, 0, 0.5 + (top - 0.5) / 2, 0, 12)] },
    { color: '#4b4f52', overhang: true, geoms: [box(2.4, 0.08, 0.08, 0, top - 0.05, 0), ...heads.map((x) => box(0.72, 0.14, 0.4, x, top - 0.1, 0))] },
    { color: '#fff1d4', unlit: true, overhang: true, geoms: heads.map((x) => box(0.6, 0.02, 0.3, x, top - 0.18, 0)) },
  ]);
}

/**
 * Parkeringsfelt (key: stallrow:<n>): n felt side om side langs x, åpne mot +z (der man kjører inn), med en linje langs baksiden.
 * Linjene er slitte: noen er brutt et stykke. Ligger rett på bakken (decal, world/objects.js), og alt er overhang, så det blir liggende
 * med midten der gjenstanden står.
 */
export function stallrow(key) {
  const n = Math.max(1, Math.min(15, Number(key.split(':')[1]) || 4));
  const { W, D, LINE } = STALL;
  const y = 0.002;
  const geoms = [box(n * W + LINE, 0.002, LINE, 0, y, -D / 2)];
  for (let k = 0; k <= n; k++) {
    const x = -n * W / 2 + k * W;
    const worn = (k * 37 + n * 11) % 5 === 0; // brutt et stykke ute mot gangen
    if (worn) geoms.push(box(LINE, 0.002, D * 0.55, x, y, -D / 2 + D * 0.275), box(LINE, 0.002, D * 0.25, x, y, D / 2 - D * 0.125));
    else geoms.push(box(LINE, 0.002, D, x, y, 0));
  }
  return parts([{ color: '#d9d5c8', overhang: true, geoms }]).map((p) => ({ ...p, decal: true }));
}

/** Et opplyst butikkvindu utenfra: varmt, lyst glass (lyser selv) med en mørk ramme og en tverrpost. */
export function litwindow() {
  const [w, h] = [1, 1.8];
  const frame = [box(w, 0.06, 0.06, 0, 0.03, 0), box(w, 0.06, 0.06, 0, h - 0.03, 0), box(0.06, h, 0.06, -w / 2 + 0.03, h / 2, 0), box(0.06, h, 0.06, w / 2 - 0.03, h / 2, 0),
    box(w, 0.04, 0.05, 0, h * 0.72, 0)];
  return parts([
    { color: '#2f3336', geoms: frame },
    { color: '#f2dcb0', unlit: true, geoms: [box(w - 0.1, h - 0.1, 0.01, 0, h / 2, -0.01)] },
  ]);
}

/** Busskuret: stolper, tak, en matt bakvegg med en opplyst rutetabell, sidevegger, en benk og et skilt på stang ved siden av. */
export function busshelter() {
  const [w, h, d] = [3.1, 2.4, 1.4];
  const posts = [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]].map(([x, z]) => box(0.07, h, 0.07, x, h / 2, z));
  return parts([
    { color: '#5b6266', geoms: [...posts, box(w + 0.3, 0.09, d + 0.3, 0, h + 0.04, 0)] },
    { color: '#c7d0d4', geoms: [box(w, 1.9, 0.03, 0, 1.15, -d / 2), box(0.03, 1.9, d * 0.7, -w / 2, 1.15, -d * 0.15), box(0.03, 1.9, d * 0.7, w / 2, 1.15, -d * 0.15)] },
    { color: '#3f4447', geoms: [box(2.2, 0.06, 0.36, 0, 0.47, -d / 2 + 0.25), box(0.05, 0.44, 0.3, -0.95, 0.22, -d / 2 + 0.25), box(0.05, 0.44, 0.3, 0.95, 0.22, -d / 2 + 0.25)] },
    { color: '#f4f1e2', unlit: true, geoms: [box(0.55, 0.75, 0.02, 0.85, 1.45, -d / 2 + 0.03)] }, // rutetabellen, lyst opp innenfra
    { color: '#5b6266', overhang: true, geoms: [cylinder(0.035, 2.7, w / 2 + 0.6, 1.35, d / 2 - 0.1, 10)] },
    { color: '#2f62a8', overhang: true, geoms: [box(0.5, 0.5, 0.03, w / 2 + 0.6, 2.5, d / 2 - 0.1)] },
    { color: '#eef0ee', overhang: true, geoms: [box(0.3, 0.3, 0.035, w / 2 + 0.6, 2.5, d / 2 - 0.1)] },
  ]);
}
