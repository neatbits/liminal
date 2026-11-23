// Bakken utenfor kartet i utendørs temaer (core/terrain.js): fra innsiden av ytterveggen og langt ut, med temaets gress og samme
// dagslys som terrenget (bakt med lysfeltet, world/daylight.js). Flat inntil feltet, så runde, bølgende åser som blir høyere
// og bredere utover, til tåken (i himmelens farge ved horisonten) og himmelkuppelen (world/sky-dome.js) tar over. I Noclip
// begynner den ved gjerdet (`level.edge`): gangene inn og ut står i kanten, så den går under skuret rundt dem – litt lavere
// enn gulvet der (GROUND_Y), så de ikke flimrer, og flat til et stykke forbi skurene. Ren logikk – MeshData.
import { MeshData, faceQuad } from './mesher.js';
import { isOutdoor } from '../core/terrain.js';
import { getTheme } from '../core/themes.js';

export const GROUND_FAR = 450; // m ut fra kartet: tåken har tatt alt før det
export const GROUND_Y = -0.05;

/** Avstandene ut fra kartet der rutenettet har linjer: tett inntil (lyset og de første åsene), glissent langt ute. */
const RING = [2, 4, 7, 11, 16, 22, 30, 40, 52, 66, 82, 100, 122, 148, 178, 214, 256, 304, 360, 410, GROUND_FAR];
const SPAN = 4; // m mellom linjene langs selve kartet

const ss = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

/**
 * Høyden på bakken utenfor kartet i (x, z). rect = [x0, z0, x1, z1] (kartet), flat = m ut fra kartet før åsene begynner.
 * Åsene er en sum av lange sinusbølger (runde topper, ingen tilfeldige kanter); de nære er lave, de fjerne høye.
 */
export function groundHeight(x, z, rect, flat, seed = 1) {
  const [x0, z0, x1, z1] = rect;
  const d = Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1)) - flat;
  if (d <= 0) return GROUND_Y;
  const p = (k) => ((seed * 9301 + k * 49297) % 233280) / 37126; // faste faser per rom (0–6,3)
  const roll = (s) => 0.5 + 0.25 * Math.sin(x / (23 * s) + p(1)) * Math.cos(z / (29 * s) + p(2))
    + 0.25 * Math.sin((x * 0.6 - z * 0.8) / (41 * s) + p(3));
  const near = 6 * ss(d / 45) * roll(0.6) ** 1.3; // hauger på 80–90 m like utenfor gjerdet
  const mid = 11 * ss((d - 25) / 110) * roll(1.3) ** 1.4;
  const far = 28 * ss((d - 60) / 220) * roll(2.6) ** 1.5;
  return GROUND_Y + near + mid + far;
}

/** { groundFar } – tom for temaer med tak, og for havet (der går vannet videre utenfor kartet, world/sea.js seaRing). */
export function buildOutdoorGround(level, field) {
  if (!isOutdoor(level) || getTheme(level.theme).sea) return { groundFar: new MeshData(field) };
  const e = Math.max(1, level.edge ?? 0);
  const rect = [e, 1, level.w - e, level.h - 1];
  const [x0, z0, x1, z1] = rect;
  // Lyset hentes fra nærmeste punkt inne i feltet – ikke fra kanten der gangene og skurene står (level.edge): der er det mørkt
  // inne, og hjørnene utenfor kartet på samme rad fikk det mørket, en lang, mørk stripe i bakken utover (dynene i Noclip).
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const lit = field && Object.assign(Object.create(field), {
    sample: (x, y, z, nx, ny, nz) => field.sample(clamp(x, x0 + 1, x1 - 1), y, clamp(z, z0 + 1, z1 - 1), nx, ny, nz),
  });
  const mesh = new MeshData(lit ?? field);
  const flat = level.edge ? level.edge + 3 : 1;
  const inner = (a, b) => {
    const n = Math.max(1, Math.round((b - a) / SPAN));
    return Array.from({ length: n + 1 }, (_, k) => a + ((b - a) * k) / n);
  };
  const xs = [...RING.slice().reverse().map((d) => x0 - d), ...inner(x0, x1), ...RING.map((d) => x1 + d)];
  const zs = [...RING.slice().reverse().map((d) => z0 - d), ...inner(z0, z1), ...RING.map((d) => z1 + d)];
  const H = (x, z) => groundHeight(x, z, rect, flat, level.seed ?? 1);
  const P = (x, z) => [x, H(x, z), z];
  const N = (x, z) => {
    const e2 = 0.5;
    const dx = (H(x + e2, z) - H(x - e2, z)) / (2 * e2);
    const dz = (H(x, z + e2) - H(x, z - e2)) / (2 * e2);
    const len = Math.hypot(dx, 1, dz);
    return [-dx / len, 1 / len, -dz / len];
  };
  for (let j = 0; j + 1 < zs.length; j++) {
    for (let i = 0; i + 1 < xs.length; i++) {
      const [a, b, c, d] = [xs[i], xs[i + 1], zs[j], zs[j + 1]];
      if (a >= x0 && b <= x1 && c >= z0 && d <= z1) continue; // selve kartet har terrenget
      const pts = [[a, c], [a, d], [b, d], [b, c]];
      faceQuad(mesh, pts.map(([x, z]) => P(x, z)), [0, 1, 0], pts, pts.map(([x, z]) => N(x, z)));
    }
  }
  return { groundFar: mesh };
}
