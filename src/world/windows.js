// Vinduer i 3D: lysning (karm) rundt åpningen, glass med himmel og sprosser, og solflekker på
// gulvet. Veggflaten rundt åpningen bygges i surfaces.js. Ren logikk – materialene (himmel og
// sol) lages i build.js.
import { sunPatch, skyOf, FRAME, sameWindow } from '../core/windows.js';
import { windowPanes } from '../core/window-panes.js';
import { getTheme } from '../core/themes.js';
import { MeshData, faceQuad, orientedBox } from './mesher.js';

const DEPTH = 0.14; // hvor langt inn i veggen glasset sitter
const UV = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
];

/** @returns {{ glass, frame, sun }} MeshData: glass og sol uten bakt lys, karmen med. */
export function buildWindows(level, field) {
  const out = { glass: new MeshData(null), frame: new MeshData(field), sun: new MeshData(null) };
  const sky = skyOf(level);
  const style = getTheme(level.theme).window;
  const bars = style?.bars === true;
  const depth = style?.depth ?? DEPTH;
  const panes = windowPanes(level);
  const byCell = new Map(panes.map((w) => [`${w.x},${w.z},${w.n}`, w]));
  for (const win of panes) {
    const a = (win.width ?? 1) / 2 - (style?.inset ?? FRAME / 2);
    const [nx, nz] = win.n;
    const [ux, uz] = [-nz, nx];
    const fx = win.x + 0.5 + nx * 0.5;
    const fz = win.z + 0.5 + nz * 0.5;
    // Punkt i åpningen: s langs veggen, d inn i veggen (bort fra rommet), høyde y.
    const P = (s, d, y) => [fx + ux * s - nx * d, y, fz + uz * s - nz * d];
    const { sill, head } = win;
    faceQuad(out.glass, [P(-a, depth, sill), P(a, depth, sill), P(a, depth, head), P(-a, depth, head)], [nx, 0, nz], UV);
    faceQuad(out.frame, [P(-a, 0, sill), P(-a, depth, sill), P(-a, depth, head), P(-a, 0, head)], [ux, 0, uz]);
    faceQuad(out.frame, [P(a, 0, sill), P(a, depth, sill), P(a, depth, head), P(a, 0, head)], [-ux, 0, -uz]);
    faceQuad(out.frame, [P(-a, 0, sill), P(a, 0, sill), P(a, depth, sill), P(-a, depth, sill)], [0, 1, 0]);
    faceQuad(out.frame, [P(-a, 0, head), P(a, 0, head), P(a, depth, head), P(-a, depth, head)], [0, -1, 0]);
    if (win.through) { // ut mot en terrasse: lysningen videre gjennom veggen, og glasset sett derfra
      faceQuad(out.glass, [P(a, depth, sill), P(-a, depth, sill), P(-a, depth, head), P(a, depth, head)], [-nx, 0, -nz], UV);
      faceQuad(out.frame, [P(-a, depth, sill), P(-a, 1, sill), P(-a, 1, head), P(-a, depth, head)], [ux, 0, uz]);
      faceQuad(out.frame, [P(a, depth, sill), P(a, 1, sill), P(a, 1, head), P(a, depth, head)], [-ux, 0, -uz]);
      faceQuad(out.frame, [P(-a, depth, sill), P(a, depth, sill), P(a, 1, sill), P(-a, 1, sill)], [0, 1, 0]);
      faceQuad(out.frame, [P(-a, depth, head), P(a, depth, head), P(a, 1, head), P(-a, 1, head)], [0, -1, 0]);
    }
    // Tredimensjonal ramme og sprosser; alt samles i én mesh for hele rommet.
    const box = (s0, s1, y0, y1, d0, d1) => orientedBox(out.frame,
      [fx + ux * s0, fz + uz * s0], [ux, uz], s1 - s0, [-nx, -nz], d0, d1, y0, y1);
    const rim = style?.flush ? 0.018 : 0.035;
    // flush: rammen ligger i veggflaten – 3 mm inn i den (ikke fremspring), ellers flimrer forsiden mot veggen der rammen går ut
    // over åpningen; veggen dekker da den delen helt.
    const front = style?.flush ? 0.003 : -0.025;
    // Ingen deler overlapper: to bokser som går inn i hverandre har flater i samme plan (forsiden, toppen), og med lyset bakt
    // i hvert sitt hjørne flimret de om hverandre når man gikk. Overliggeren og bunnstykket går mellom sidestykkene,
    // sprossene og stolpene stopper ved tverrstykket, og vinduskarmen går bare til midten mot et vindu ved siden av.
    box(-a - rim, -a + rim, sill - rim, head + rim, front, 0.025);
    box(a - rim, a + rim, sill - rim, head + rim, front, 0.025);
    box(-a + rim, a - rim, head - rim, head + rim, front, 0.025);
    if (style?.flush) box(-a + rim, a - rim, sill - rim, sill + rim, front, 0.025);
    else {
      const twin = (sign) => sameWindow(win, byCell.get(`${win.x + ux * sign},${win.z + uz * sign},${win.n}`));
      box(twin(-1) ? -0.5 : -a - 0.06, twin(1) ? 0.5 : a + 0.06, sill - 0.055, sill + 0.015, -0.12, depth);
      // Indre glasslist (sash) helt inne ved glassflaten så ruten sitter i en ekte trinnvis karm.
      const sW = 0.024;
      const [sd0, sd1] = [depth - 0.028, depth + 0.012];
      box(-a, -a + sW, sill + 0.015, head, sd0, sd1);
      box(a - sW, a, sill + 0.015, head, sd0, sd1);
      box(-a + sW, a - sW, head - sW, head, sd0, sd1);
      box(-a + sW, a - sW, sill + 0.015, sill + 0.015 + sW, sd0, sd1);
    }
    if (win.through) { // utvendig karm rundt åpningen mot uteområdet (hus i Meadows, butikk på parkeringsplassen, terrasser)
      const [o0, o1] = [1 - 0.025, 1 + 0.025];
      box(-a - rim, -a + rim, sill - rim, head + rim, o0, o1);
      box(a - rim, a + rim, sill - rim, head + rim, o0, o1);
      box(-a + rim, a - rim, head - rim, head + rim, o0, o1);
      box(-a + rim, a - rim, sill - rim, sill + rim, o0, o1);
    }
    if (bars) {
      const mid = (sill + head) / 2;
      const side = style?.flush ? 0 : 0.024; // mellom glasslistene, ikke inn i dem
      const [y0, y1] = style?.flush ? [sill, head] : [sill + 0.039, head - side]; // fra glasslist til glasslist
      box(-0.015, 0.015, y0, mid - 0.018, DEPTH - 0.045, DEPTH - 0.01);
      box(-0.015, 0.015, mid + 0.018, y1, DEPTH - 0.045, DEPTH - 0.01);
      box(-a + side, a - side, mid - 0.018, mid + 0.018, DEPTH - 0.045, DEPTH - 0.01);
    }
    // Butikkvindu (posts/transom): smale stolper omtrent hver `posts` m i et sammenhengende glassfelt, og en tverrpost
    // `transom` m over gulvet, så det ikke blir ett stort, blankt bånd.
    const transom = style?.transom && win.floor + style.transom < head - 0.2 ? win.floor + style.transom : null;
    if (style?.posts && 2 * a > style.posts * 1.5) {
      const count = Math.round((2 * a) / style.posts);
      for (let k = 1; k < count; k++) {
        const s = -a + (k * 2 * a) / count;
        const spans = transom === null ? [[sill, head]] : [[sill, transom - 0.03], [transom + 0.03, head]];
        for (const [y0, y1] of spans) if (y1 > y0) box(s - 0.03, s + 0.03, y0, y1, depth - 0.06, depth - 0.004);
      }
    }
    if (transom !== null) box(-a, a, transom - 0.03, transom + 0.03, depth - 0.06, depth - 0.004);
    const patch = sunPatch(level, win, sky.sun);
    if (patch) {
      const y = win.floor + 0.004;
      const pts = patch.points.map(([x, z]) => [x, y, z]);
      faceQuad(out.sun, pts, [0, 1, 0], [
        [0, 0],
        [1, 0],
        [1, patch.top],
        [0, patch.top],
      ]);
    }
  }
  return out;
}
