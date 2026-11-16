// Bølgesklien i 3D (core/slides.js WAVE): et bredt tverrsnitt – flat bunn, avrundede hjørner og høye, loddrette sider – feid langs
// den rette banen med bølgene. Innsiden får sklienes blanke innside (vannfilmen), utsiden og kantene utsiden; lyset bakes per
// hjørne med tverrsnittets egen normal, så rundingene ser glatte ut. Ren logikk – MeshData med bakt lys.
import { WAVE } from '../core/slides.js';
import { faceQuad } from './mesher.js';
import { WALL } from './slide-shell.js';

const CORNER = 0.35; // radius i hjørnene mellom bunnen og sidene
const ARC = 6; // segmenter i hver runding

const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const norm = (v) => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/**
 * Tverrsnittet fra venstre kant over bunnen til høyre kant: [{ u, v, n: [nu, nv] }] – u på tvers (fra midten), v opp fra bunnen,
 * n innover (mot den som sklir). Eksportert for testene.
 */
export function waveProfile() {
  const { HALF, SIDE } = WAVE;
  const right = [{ u: 0, v: 0, n: [0, 1] }];
  for (let k = 0; k <= ARC; k++) {
    const a = (k / ARC) * (Math.PI / 2); // fra bunnen (0) til siden (π/2)
    right.push({ u: HALF - CORNER + Math.sin(a) * CORNER, v: CORNER - Math.cos(a) * CORNER, n: [-Math.sin(a), Math.cos(a)] });
  }
  right.push({ u: HALF, v: SIDE, n: [-1, 0] });
  const left = right.slice(1).reverse().map((p) => ({ u: -p.u, v: p.v, n: [-p.n[0], p.n[1]] }));
  return [...left, ...right];
}

/** Rammen i et banepunkt: bunnpunktet, tvers (vannrett) og opp (vinkelrett på fallet). */
function frame(p) {
  const side = [p.side[0], 0, p.side[1]];
  const up = norm(cross(p.t, side));
  return { base: [p.x, p.y, p.z], side, up: up[1] < 0 ? up.map((v) => -v) : up };
}

const at = (f, q, r = 0) => add(add(f.base, f.side, q.u - q.n[0] * r), f.up, q.v - q.n[1] * r); // r: så langt ut fra innsiden
const dir = (f, n, k = 1) => norm(add(f.side.map((v) => v * n[0] * k), f.up, n[1] * k));

/** Legger bølgesklien langs `path` (slidePath med wave) i { slideIn, slideOut }. */
export function buildWave(mesh, path) {
  const frames = path.samples.map(frame);
  const prof = waveProfile();
  for (let i = 0; i < frames.length - 1; i++) {
    const [f0, f1] = [frames[i], frames[i + 1]];
    for (let j = 0; j < prof.length - 1; j++) {
      const [a, b] = [prof[j], prof[j + 1]];
      const quad = (r) => [at(f0, a, r), at(f0, b, r), at(f1, b, r), at(f1, a, r)];
      const inward = [dir(f0, a.n), dir(f0, b.n), dir(f1, b.n), dir(f1, a.n)];
      const mid = norm(inward.reduce((s, d) => add(s, d), [0, 0, 0]));
      faceQuad(mesh.slideIn, quad(0), mid, undefined, inward);
      faceQuad(mesh.slideOut, quad(WALL), mid.map((v) => -v), undefined, inward.map((d) => d.map((v) => -v)));
    }
    // Kantene øverst på sidene.
    for (const q of [prof[0], prof[prof.length - 1]]) {
      faceQuad(mesh.slideOut, [at(f0, q), at(f0, q, WALL), at(f1, q, WALL), at(f1, q)], f0.up);
    }
  }
  // Endene: godset rundt tverrsnittet, ved plattformen og ved utløpet.
  for (const [f, k] of [[frames[0], -1], [frames[frames.length - 1], 1]]) {
    const t = norm(cross(f.side, f.up)).map((v) => v * k); // cross(side, up) er fremover langs banen: bakover ved plattformen
    for (let j = 0; j < prof.length - 1; j++) {
      const [a, b] = [prof[j], prof[j + 1]];
      faceQuad(mesh.slideOut, [at(f, a), at(f, b), at(f, b, WALL), at(f, a, WALL)], t);
    }
  }
}
