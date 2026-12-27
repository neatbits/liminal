// Flere ting i flyplassterminalen (core/object-catalog-dress.js): veiviserskiltene i taket, gateskranken, gatedøra, skjermen over
// bagasjebåndet og rullebåndet man kan gå på. De eldre tingene: props-airport.js. Forsiden mot +z.
import { box, cylinder, parts } from './props-geo.js';
import { label, plane, rod } from './props-seam-kit.js';

const YELLOW = '#f3c21d';
const INK = '#17191b';
const v = (key) => +key.split(':')[1] || 0;

/** Tekstene på veiviserskiltene: [ruten til venstre, teksten, 1 = gul bunn]. */
export const AIR_SIGNS = [
  ['↑', 'Gates 1 – 20', 1], ['←', 'Baggage claim', 0], ['→', 'Arrivals', 1], ['↑', 'Transfers', 0], ['↑', 'Passport control', 1],
  ['→', 'Exit', 0], ['14', 'Gate', 1], ['↑', 'Departures', 1], ['●', 'Nothing to declare', 0], ['◎', 'Meeting point', 1],
];

function sign(key, drop) {
  const n = v(key) % AIR_SIGNS.length, [mark, text, bright] = AIR_SIGNS[n];
  const [bg, ink] = bright ? [YELLOW, INK] : ['#24282c', YELLOW];
  const map = label(`air:${n}`, 2.6, 0.5, bg, [{ text: mark, size: 0.7, y: 0.54, x: 0.1, color: ink }, { text, size: 0.46, y: 0.54, x: 0.57, color: ink }]);
  return parts([
    { color: '#3a3f44', geoms: [box(2.66, 0.56, 0.12, 0, 0.28, 0), ...[-1.05, 1.05].map((x) => cylinder(0.014, drop, x, 0.56 + drop / 2, 0, 6))] },
    { color: '#ffffff', map, unlit: true, geoms: [plane(2.6, 0.5, 0, 0.28, 0.063), plane(2.6, 0.5, 0, 0.28, -0.063, Math.PI)] },
  ]);
}
export const airsign = (key) => sign(key, 0.3);
export const airsignhigh = (key) => sign(key, 2.2);

/** Gateskranken: disk med lys kant, to skjermer og en mørk bakvegg med gatenummeret (o.v). */
export function gatedesk(key) {
  const n = v(key) || 14;
  const map = label(`gate:${n}`, 1.3, 0.9, INK, [{ text: 'GATE', size: 0.2, y: 0.2, color: '#d9dde0' }, { text: String(n), size: 0.62, y: 0.62, color: YELLOW }]);
  const screen = label('gatescreen', 0.4, 0.26, '#10263a', [{ text: 'DELAYED', size: 0.24, y: 0.4, color: '#ffb84a' }, { text: 'PLEASE WAIT', size: 0.14, y: 0.72, color: '#a9c4d8' }]);
  return parts([
    { color: '#d5d9db', geoms: [box(2.1, 0.98, 0.55, 0, 0.55, 0.2), box(0.55, 0.98, 0.3, -0.78, 0.55, -0.15)] },
    { color: '#33383d', geoms: [box(2.06, 0.08, 0.5, 0, 0.04, 0.2), box(2.2, 0.045, 0.66, 0, 1.06, 0.2), box(1.4, 2.25, 0.08, 0, 1.125, -0.42)] },
    { color: '#2f6ea6', geoms: [box(2.12, 0.16, 0.01, 0, 0.78, 0.48)] },
    { color: '#dcefff', unlit: true, geoms: [box(2.1, 0.02, 0.012, 0, 0.9, 0.481)] },
    { color: '#22262a', geoms: [-0.45, 0.5].flatMap((x) => [box(0.44, 0.3, 0.03, x, 1.32, 0.12), cylinder(0.02, 0.14, x, 1.13, 0.12, 8)]) },
    { color: '#ffffff', map: screen, unlit: true, geoms: [-0.45, 0.5].map((x) => plane(0.4, 0.26, x, 1.32, 0.103, Math.PI)) },
    { color: '#ffffff', map, unlit: true, geoms: [plane(1.3, 0.9, 0, 1.78, -0.378)] },
  ]);
}

/** Døra ut til flybroen: dobbel ståldør med smale ruter i en gul ramme, og gatenummeret (o.v) i en lyskasse over. */
export function gatedoor(key) {
  const n = v(key) || 14;
  const map = label(`gatedoor:${n}`, 2.1, 0.42, YELLOW, [{ text: `Gate ${n}`, size: 0.68, y: 0.54, color: INK }]);
  return parts([
    { color: '#4a5158', geoms: [box(2.3, 0.1, 0.16, 0, 2.3, 0), box(0.1, 2.3, 0.16, -1.1, 1.15, 0), box(0.1, 2.3, 0.16, 1.1, 1.15, 0), box(2.3, 0.52, 0.18, 0, 2.62, 0)] },
    { color: '#aab1b6', finish: 'paint', geoms: [-0.525, 0.525].map((x) => box(1.02, 2.22, 0.06, x, 1.12, -0.02)) },
    { color: '#10161c', geoms: [-0.3, 0.3].map((x) => box(0.16, 0.9, 0.012, x, 1.5, 0.014)) },
    { color: YELLOW, geoms: [-0.525, 0.525].map((x) => box(1.0, 0.07, 0.012, x, 0.42, 0.014)) },
    { color: '#d5d9dc', finish: 'steel', geoms: [-0.525, 0.525].map((x) => box(0.7, 0.05, 0.05, x, 1.0, 0.045)) },
    { color: '#ffffff', map, unlit: true, geoms: [plane(2.1, 0.42, 0, 2.62, 0.093)] },
  ]);
}

const BELTS = [['FLIGHT 0', 'DELAYED'], ['FLIGHT 19', 'LAST BAG'], ['– – –', 'NO FLIGHT']];

/** Søylen med skjermen ved bagasjebåndet: nummeret på båndet, og flyet som ingen er kommet med. */
export function bagscreen(key) {
  const n = v(key) % 3, [flight, state] = BELTS[n];
  const map = label(`belt:${n}`, 1.1, 0.7, '#0d1b2a', [{ text: `BELT ${n + 1}`, size: 0.3, y: 0.22, color: YELLOW }, { text: flight, size: 0.2, y: 0.54, color: '#e8f0f5' }, { text: state, size: 0.17, y: 0.8, color: '#ff9d4a' }]);
  return parts([
    { color: '#c3c9cc', finish: 'steel', geoms: [cylinder(0.05, 1.9, 0, 0.95, 0, 12), cylinder(0.26, 0.03, 0, 0.015, 0, 20)] },
    { color: '#24282c', geoms: [box(1.2, 0.8, 0.14, 0, 2.2, 0)] },
    { color: '#ffffff', map, unlit: true, geoms: [plane(1.1, 0.7, 0, 2.2, 0.073), plane(1.1, 0.7, 0, 2.2, -0.073, Math.PI)] },
  ]);
}

/** Rullebåndet, 2 m om gangen (står stille): den mørke, rillede duken med gule kanter. Man går rett over det. */
export function walkbelt() {
  const ribs = [];
  for (let x = -0.98; x < 1; x += 0.08) ribs.push(box(0.03, 0.004, 1.08, x, 0.014, 0));
  return parts([
    { color: '#23272a', geoms: [box(2, 0.012, 1.14, 0, 0.006, 0)] },
    { color: '#4b5257', geoms: ribs },
    { color: YELLOW, geoms: [-1, 1].map((s) => box(2, 0.016, 0.05, 0, 0.008, s * 0.545)) },
  ]);
}

/** Siden av rullebåndet, 2 m: glass, lys sokkel og svart håndlist. */
export function walkrail() {
  return parts([
    { color: '#b9c0c4', finish: 'steel', geoms: [box(2, 0.22, 0.16, 0, 0.11, 0)] },
    { color: '#dff1ff', unlit: true, geoms: [box(1.96, 0.02, 0.165, 0, 0.17, 0)] },
    { color: '#17191b', geoms: [rod(0.035, [-1, 0.97, 0], [1, 0.97, 0], 10)] },
    { color: '#6f8d99', glass: 0.1, geoms: [plane(2, 0.72, 0, 0.58, 0)] },
  ]);
}
