// Innredning av enkle former (core/object-catalog-rooms.js), forsiden mot +z og bunnen i y = 0:
// speil, arkivhyller, heisdører og rammen til glassvegger (nattbordet og kopimaskinen er modeller).
import { box, cylinder, parts } from './props-geo.js';
import { HALF_WALL, GLASS_WALL } from '../core/half-walls.js';

const DARK = '#2c2e31';

/** Firkanten på lagerveggen i Noclip: en tegnet ramme som en dør, med skrå streker innenfor (som kritt eller tusj). */
export function noclipmark() {
  const [w, h, t] = [1, 2.1, 0.035];
  const lines = [box(w, t, 0.01, 0, t / 2, 0), box(w, t, 0.01, 0, h - t / 2, 0), box(t, h, 0.01, -w / 2 + t / 2, h / 2, 0), box(t, h, 0.01, w / 2 - t / 2, h / 2, 0)];
  const len = Math.hypot(w - 2 * t, w - 2 * t);
  for (let y = 0.1 + w / 2; y <= h - w / 2 - 0.05; y += 0.24) lines.push(box(len, t * 0.8, 0.01, 0, 0, 0).rotateZ(Math.PI / 4).translate(0, y, 0.001));
  return parts([{ color: '#2e2b27', geoms: lines }]);
}

/**
 * En lapp stiftet på veggen (Noclip, ved inngangen til hvert område): et hvitt ark, litt skjevt, med blå-grå håndskrevne
 * linjer og en stift øverst. Bunnen i y = 0 (catalogens lift setter høyden), baksiden mot veggen.
 */
export function letter() {
  const [w, h, t] = [0.21, 0.28, 0.002];
  const tilt = (g) => g.rotateZ(0.05).translate(0, 0.006, 0); // hengt litt skjevt
  const sheet = [box(w, h * 0.62, t, 0, h * 0.69, 0.006), box(w, h * 0.38, t, 0, h * 0.19, 0.009)].map(tilt); // bretten litt ut fra veggen
  const lines = [];
  for (let k = 0; k < 11; k++) {
    const y = h - 0.035 - k * 0.022;
    const len = k === 0 ? 0.07 : k === 10 ? 0.05 : 0.13 + ((k * 37) % 5) * 0.006; // hilsen øverst, kort linje nederst
    lines.push(tilt(box(len, 0.0035, 0.0006, -w / 2 + 0.025 + len / 2, y, (y > h * 0.38 ? 0.006 : 0.009) + t / 2 + 0.0004)));
  }
  const staple = tilt(box(0.012, 0.003, 0.004, 0, h - 0.012, 0.009));
  return parts([{ color: '#f4f2ec', geoms: sheet }, { color: '#4a5266', geoms: lines }, { color: '#8a8f93', geoms: [staple] }]);
}

/**
 * Et innrammet fotografi (Noclip, gen/noclip-photos.js): mørk treramme med lyst passepartout, og selve bildet som egen del (photo)
 * – forsiden av den tynne boksen har UV 0–1 over hele bildet. Bunnen i y = 0, baksiden mot veggen.
 */
export function photo() {
  const [w, h, t, b] = [0.62, 0.48, 0.03, 0.035]; // rammen: bredde, høyde, dybde, kant
  const frame = [box(w, b, t, 0, b / 2, 0), box(w, b, t, 0, h - b / 2, 0), box(b, h, t, -w / 2 + b / 2, h / 2, 0), box(b, h, t, w / 2 - b / 2, h / 2, 0)];
  const [pw, ph] = [w - 2 * b, h - 2 * b];
  const [iw, ih] = [pw - 0.06, ph - 0.06]; // bildet innenfor passepartouten
  return parts([
    { color: '#3a2a1e', geoms: frame },
    { color: '#ece8de', geoms: [box(pw, ph, 0.004, 0, h / 2, -0.006)] },
    { color: '#ffffff', geoms: [box(iw, ih, 0.002, 0, h / 2 + 0.006, -0.002)], photo: true },
  ]);
}

/**
 * En dør i veggen som ikke går opp (Noclip, feil skala: gen/noclip-doors.js): karm, et malt dørblad med fire fyllinger og en
 * messingknott. Vanlig størrelse; o.scale gjør den bitte liten nede ved gulvet eller altfor høy. Bunnen i y = 0, baksiden mot veggen.
 */
export function walldoor() {
  const [w, h, t] = [1, 2.15, 0.07]; // karmen ytterst
  const [dw, dh] = [0.84, 2.07]; // dørbladet
  const frame = [box(0.08, h, t, -w / 2 + 0.04, h / 2, 0), box(0.08, h, t, w / 2 - 0.04, h / 2, 0), box(w, 0.08, t, 0, h - 0.04, 0)];
  const panels = [];
  for (const [y, ph] of [[0.25, 0.75], [1.12, 0.78]]) for (const x of [-0.2, 0.2]) panels.push(box(0.3, ph, 0.012, x, y + ph / 2, -0.004));
  const knob = cylinder(0.028, 0.06, 0, 0, 0, 12).rotateX(Math.PI / 2).translate(0.32, 1.02, 0.02); // stikker ut fra bladet
  return parts([
    { color: '#bdb6a6', geoms: frame },
    { color: '#d9d4c7', geoms: [box(dw, dh, 0.025, 0, dh / 2, -0.02), ...panels] },
    { color: '#b08d3c', geoms: [knob] },
  ]);
}

/** Et mørkt vindu inn til et rom uten lys: brun karm og nesten svart glass (hallene i Level 0). */
export function darkwindow() {
  const [w, h] = [1.6, 1.05];
  return parts([
    { color: '#4a3c2c', geoms: [box(w, 0.07, 0.08, 0, 0.035, 0), box(w, 0.07, 0.08, 0, h - 0.035, 0), box(0.07, h, 0.08, -w / 2 + 0.035, h / 2, 0), box(0.07, h, 0.08, w / 2 - 0.035, h / 2, 0)] },
    { color: '#1b1d1f', geoms: [box(w - 0.12, h - 0.12, 0.01, 0, h / 2, -0.01)] },
    { color: '#6b7275', geoms: [box(w - 0.1, 0.03, 0.06, 0, 0.05, 0.03)] },
  ]);
}

/** Ventil i gulvet: en flat, mørk rist. */
export function floorvent() {
  const slats = Array.from({ length: 5 }, (_, k) => box(0.26, 0.006, 0.012, 0, 0.009, -0.05 + k * 0.025));
  return parts([
    { color: '#3a3833', geoms: [box(0.3, 0.006, 0.14, 0, 0.003, 0)] },
    { color: '#6a665c', geoms: slats },
  ]);
}

/** Speilet over vasken på bad og toaletter (vasken selv er en modell). */
export function mirror() {
  return parts([
    { color: '#aebabd', geoms: [box(0.52, 0.72, 0.012, 0, 0.38, 0.004)] },
    { color: DARK, geoms: [box(0.56, 0.76, 0.008, 0, 0.38, -0.006)] },
  ]);
}

export function archiveshelf() {
  const [w, h, d] = [1.9, 2.05, 0.5];
  const levels = [0.1, 0.5, 0.9, 1.3, 1.7];
  const cardboard = [[], []];
  levels.forEach((y, k) => {
    for (let i = 0; i < 5; i++) {
      if ((k * 3 + i * 7) % 6 === 5) continue; // noen hull
      const lean = ((k * 5 + i * 3) % 4) * 0.02;
      cardboard[(k + i) % 2].push(box(0.32, 0.26 + lean, 0.36, -0.72 + i * 0.36, y + 0.15 + lean / 2, 0));
    }
  });
  return parts([
    { color: '#5d6266', geoms: [...[-1, 1].flatMap((x) => [-1, 1].map((z) => box(0.04, h, 0.04, x * (w / 2 - 0.02), h / 2, z * (d / 2 - 0.02)))),
      ...levels.map((y) => box(w, 0.025, d, 0, y, 0))] },
    { color: '#a58a60', geoms: cardboard[0] },
    { color: '#8f7650', geoms: cardboard[1] },
  ]);
}

export function elevator() {
  const [w, h] = [1.7, 2.22];
  return parts([
    { color: '#6e7377', geoms: [box(0.12, h, 0.08, -w / 2 + 0.06, h / 2, 0), box(0.12, h, 0.08, w / 2 - 0.06, h / 2, 0), box(w, 0.14, 0.08, 0, h - 0.07, 0)] },
    { color: '#a5abae', geoms: [box(0.72, 2.06, 0.03, -0.365, 1.03, 0.005), box(0.72, 2.06, 0.03, 0.365, 1.03, 0.005)] },
    { color: DARK, geoms: [box(0.012, 2.06, 0.034, 0, 1.03, 0.006), box(w - 0.24, 0.02, 0.09, 0, 0.01, 0.01)] },
    { color: '#ffb35a', unlit: true, geoms: [box(0.2, 0.05, 0.005, 0, h - 0.07, 0.042)] },
  ]);
}

/** Rammen; selve glasset tegnes av world/glass-walls.js (gjennomsiktig, tegnes for seg). */
export function glasswall() {
  const { width: w } = HALF_WALL;
  const { height: h, depth: d } = GLASS_WALL;
  return parts([{ color: '#7b8186', geoms: [
    box(w, 0.08, d, 0, 0.04, 0), box(w, 0.05, d, 0, h - 0.025, 0),
    ...[-1.47, -0.5, 0.5, 1.47].map((x) => box(0.05, h, d, x, h / 2, 0)),
  ] }]);
}
