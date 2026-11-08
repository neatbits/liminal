// Glasskuppelen midt i taket over atriet i kjøpesenteret (core/mall-roof.js): glasset som en flat kulekalott, ribber og ringer i
// mørk ramme, en kraftig kranslist der kuppelen møter taket og en rosa lysring rundt. Taket rundt hullet bygges også her
// (domeCeiling, brukt av world/surfaces.js): småruter utenfor sirkelen, og kanten skjules under kranslisten. Ren logikk.
import { mallRoof, domeHeight } from '../core/mall-roof.js';
import { MeshData, faceQuad } from './mesher.js';
import { beam } from './railings.js';

const SEGMENTS = 48; // rundt
const RINGS = 10; // fra toppen ut til kanten
const RIBS = 12;
const CUT = 8; // småruter per meter i taket rundt hullet
const CROWN = { w: 0.3, h: 0.24, out: 0.03 }; // kranslisten: bredde, høyde, midten så langt utenfor kanten (dekker kanten av taket)
const DOWN = [0, -1, 0];

/** Taket i en rute under kuppelen (mask): bare utenfor sirkelen. gain: som det vanlige taket (world/surfaces.js). */
export function domeCeiling(mesh, roof, cx, cz, y, gain) {
  const s = 1 / CUT;
  for (let j = 0; j < CUT; j++) {
    for (let i = 0; i < CUT; i++) {
      const [x0, z0] = [cx + i * s, cz + j * s];
      if (Math.hypot(x0 + s / 2 - roof.cx, z0 + s / 2 - roof.cz) < roof.r) continue;
      const [x1, z1] = [x0 + s, z0 + s];
      mesh.quad([x0, y, z0, x0, z0], [x1, y, z0, x1, z0], [x1, y, z1, x1, z1], [x0, y, z1, x0, z1], DOWN, [gain, gain, gain, gain]);
    }
  }
}

/** Punktet på glasset i avstand d fra midten, i retning a. */
const onGlass = (r, d, a, drop = 0) => [r.cx + Math.cos(a) * d, domeHeight(r, d) - drop, r.cz + Math.sin(a) * d];

/** En ring av bjelker i høyden y (eller på glasset når y er null) med radius d. */
function ring(mesh, r, d, y, w, h, drop = 0) {
  const at = (k) => {
    const a = (k / SEGMENTS) * Math.PI * 2;
    return y === null ? onGlass(r, d, a, drop) : [r.cx + Math.cos(a) * d, y, r.cz + Math.sin(a) * d];
  };
  for (let k = 0; k < SEGMENTS; k++) beam(mesh, at(k), at(k + 1), w, h);
}

export function buildMallRoof(level, field) {
  const out = {
    mallRoofGlass: new MeshData(null),
    mallRoofFrame: new MeshData(field),
    mallRoofGlow: new MeshData(null),
  };
  const r = mallRoof(level);
  if (!r) return out;
  const d = (k) => (r.r * k) / RINGS;
  const a = (j) => (j / SEGMENTS) * Math.PI * 2;
  // Glasset: vendt ned mot atriet.
  for (let k = 0; k < RINGS; k++) {
    for (let j = 0; j < SEGMENTS; j++) {
      const p = [onGlass(r, d(k), a(j)), onGlass(r, d(k), a(j + 1)), onGlass(r, d(k + 1), a(j + 1)), onGlass(r, d(k + 1), a(j))];
      faceQuad(out.mallRoofGlass, p, DOWN);
    }
  }
  // Ribbene fra kranslisten opp mot toppen, og ringene på tvers – litt under glasset, så de ses innenfra.
  const RIB = 0.1;
  for (let n = 0; n < RIBS; n++) {
    const angle = (n / RIBS) * Math.PI * 2;
    for (let k = 1; k < RINGS; k++) beam(out.mallRoofFrame, onGlass(r, d(k), angle, RIB / 2), onGlass(r, d(k + 1), angle, RIB / 2), 0.08, RIB);
  }
  for (const f of [0.45, 0.78]) ring(out.mallRoofFrame, r, r.r * f, null, 0.05, 0.07, 0.04);
  ring(out.mallRoofFrame, r, d(1), null, 0.12, 0.12, 0.06); // ringen rundt toppen, der ribbene møtes
  ring(out.mallRoofFrame, r, r.r + CROWN.out, r.base - CROWN.h / 2 + 0.04, CROWN.w, CROWN.h); // kranslisten
  ring(out.mallRoofGlow, r, r.r + CROWN.out + CROWN.w / 2 + 0.06, r.base - 0.05, 0.035, 0.035); // lysringen
  return out;
}
