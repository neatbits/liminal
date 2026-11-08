// Landskapet (core/themes-outdoor.js): hvitt stakittgjerde (én meter, stolpe i venstre ende) og vinduet på utsiden av husene
// (det ekte vinduet vender inn, core/windows.js). Forsiden mot +z, bunnen i y = 0 (props-geo.js).
import { box, parts } from './props-geo.js';

const WHITE = '#f3f1ea';

/**
 * Stakitt (len meter): spisse spiler bak to sprosser – forsiden vender inn i hagen, så spilene vender ut mot stien – og en stolpe
 * per meter i venstre ende (naboen har sin).
 */
export function picketfence(key, len = 1) {
  const pickets = [];
  const n = 8 * len;
  const posts = Array.from({ length: len }, (_, k) => box(0.08, 1.02, 0.08, -len / 2 + k + 0.04, 0.51, 0.01));
  for (let k = 0; k < n; k++) {
    const x = -len / 2 + (k + 0.5) / 8;
    pickets.push(box(0.075, 0.9, 0.02, x, 0.45, -0.012));
    pickets.push(box(0.053, 0.053, 0.02, 0, 0, 0).rotateZ(Math.PI / 4).translate(x, 0.9, -0.012)); // spissen
  }
  return parts([
    { color: WHITE, geoms: pickets },
    { color: '#e6e3da', geoms: [box(len, 0.07, 0.024, 0, 0.28, 0.012), box(len, 0.07, 0.024, 0, 0.7, 0.012), ...posts] },
  ]);
}

/** Tre meter stakitt: lange strekk rundt hagene (gen/meadow-houses.js), så rommet ikke fylles opp med gjerdebiter. */
export const picketfence3 = (key) => picketfence(key, 3);

/** Vinduet utenfra: hvit karm med kryss, mørke ruter med lysere himmel i de øverste, og en liten vannbrett under. */
export function housewindow() {
  const [w, h, t] = [1.1, 1.25, 0.06];
  const f = 0.07;
  const frame = [box(w, f, t, 0, f / 2, 0), box(w, f, t, 0, h - f / 2, 0), box(f, h, t, -w / 2 + f / 2, h / 2, 0), box(f, h, t, w / 2 - f / 2, h / 2, 0),
    box(w - 2 * f, 0.05, t * 0.8, 0, h * 0.55, 0), box(0.05, h - 2 * f, t * 0.8, 0, h / 2, 0)];
  const pane = (x, y0, y1) => box(w / 2 - f - 0.02, y1 - y0, 0.01, x, (y0 + y1) / 2, -0.012);
  const px = w / 4 - 0.005;
  return parts([
    { color: WHITE, geoms: [...frame, box(w + 0.1, 0.04, 0.12, 0, -0.01, 0.03)] },
    { color: '#24303c', geoms: [pane(-px, f, h * 0.55), pane(px, f, h * 0.55)] },
    { color: '#5d7590', geoms: [pane(-px, h * 0.55, h - f), pane(px, h * 0.55, h - f)] },
  ]);
}
