// Authentic 1985 shopping mall architectural details: dual pastel neon cove tubes and brass fascia trim
// along 2nd-floor atrium balconies, brass pillar collars, shopfront neon accents, inner skylight ring
// and hanging pastel atrium banners. Pure logic (no Three.js).
import { TILE, getTile } from '../core/level.js';
import { deckAt, floorAt, ceilingAt, SLAB } from '../core/heights.js';
import { mallRoof } from '../core/mall-roof.js';
import { shopfronts } from '../core/shopfronts.js';
import { pillarInfo } from '../core/pillars.js';
import { MeshData, faceQuad, orientedBox } from './mesher.js';
import { SIDES } from './caps.js';
import { openSpans } from './decks.js';
import { beam } from './railings.js';

const BANNER_COUNT = 6;
const BANNER_W = 0.92;
const BANNER_H = 1.65;

/** Thin glowing tube or brass molding running horizontally along edge [L -> R] pushed out by `out` along normal. */
function edgeStrip(mesh, L, R, n, y, thickness, out) {
  const a = [L[0] + n[0] * out, y, L[1] + n[2] * out];
  const b = [R[0] + n[0] * out, y, R[1] + n[2] * out];
  beam(mesh, a, b, thickness, thickness);
}

/** 4-sided rectangular brass collar around a square mall pillar. */
function pillarCollar(mesh, px, pz, r, y, h) {
  const e = r + 0.016;
  const pts = [[px - e, pz - e], [px + e, pz - e], [px + e, pz + e], [px - e, pz + e]];
  for (let k = 0; k < 4; k++) {
    const a = pts[k], b = pts[(k + 1) % 4];
    beam(mesh, [a[0], y, a[1]], [b[0], y, b[1]], 0.022, h);
  }
}

/** Circular neon or brass ring under the skylight dome. */
function domeRing(mesh, r, radius, y, w, h, segs = 48) {
  const at = (k) => {
    const a = (k / segs) * Math.PI * 2;
    return [r.cx + Math.cos(a) * radius, y, r.cz + Math.sin(a) * radius];
  };
  for (let k = 0; k < segs; k++) beam(mesh, at(k), at(k + 1), w, h);
}

/** Hanging 1985 pastel banners suspended around the skylight ring on thin cables. */
function addBanners(out, roof) {
  if (!roof || roof.r < 3.2) return;
  const rad = roof.r + 0.42;
  const topY = roof.base - 0.55;
  const botY = topY - BANNER_H;
  if (botY < 4.7) return; // keep well clear of 2nd-floor walkers
  for (let k = 0; k < BANNER_COUNT; k++) {
    const a = ((k + 0.5) / BANNER_COUNT) * Math.PI * 2;
    const cx = roof.cx + Math.cos(a) * rad;
    const cz = roof.cz + Math.sin(a) * rad;
    // Tangent along the dome rim; normal pointing toward atrium center
    const tx = -Math.sin(a), tz = Math.cos(a);
    const nx = -Math.cos(a), nz = -Math.sin(a);
    const hw = BANNER_W / 2;
    const p0 = [cx - tx * hw, botY, cz - tz * hw];
    const p1 = [cx + tx * hw, botY, cz + tz * hw];
    const p2 = [cx + tx * hw, topY, cz + tz * hw];
    const p3 = [cx - tx * hw, topY, cz - tz * hw];
    const u0 = (k % 3) / 3, u1 = u0 + 1 / 3;
    faceQuad(out.mallBanners, [p0, p1, p2, p3], [nx, 0, nz], [[u0, 0], [u1, 0], [u1, 1], [u0, 1]]);
    // Top and bottom brass banner rods + thin suspension wires up to ceiling
    beam(out.mallBrass, [p3[0], topY + 0.015, p3[2]], [p2[0], topY + 0.015, p2[2]], 0.024, 0.024);
    beam(out.mallBrass, [p0[0], botY - 0.015, p0[2]], [p1[0], botY - 0.015, p1[2]], 0.02, 0.02);
    for (const s of [-0.36, 0.36]) {
      const wx = cx + tx * s, wz = cz + tz * s;
      orientedBox(out.mallBrass, [wx - 0.005, wz - 0.005], [1, 0], 0.01, [0, 1], 0, 0.01, topY + 0.02, roof.base);
    }
  }
}

export function buildMallAtrium80s(level, field) {
  const out = {
    mallNeonPink: new MeshData(null),
    mallNeonTeal: new MeshData(null),
    mallBrass: new MeshData(field),
    mallBanners: new MeshData(field),
  };
  if (level.theme !== 'mall') return out;

  // 1. Dual 80s neon cove tubes (pink + seafoam teal) & brass fascia moldings along 2nd-floor balcony edges.
  for (let cz = 1; cz < level.h - 1; cz++) {
    for (let cx = 1; cx < level.w - 1; cx++) {
      const d = deckAt(level, cx, cz);
      if (d) {
        for (const s of SIDES) {
          const nx = cx + s.dx, nz = cz + s.dz;
          if (getTile(level, nx, nz) === TILE.WALL || deckAt(level, nx, nz)) continue;
          const L = [cx + s.L[0], cz + s.L[1]];
          const R = [cx + s.R[0], cz + s.R[1]];
          const n = [-s.n[0], 0, -s.n[2]];
          edgeStrip(out.mallBrass, L, R, n, d - 0.025, 0.032, 0.012);
          edgeStrip(out.mallNeonPink, L, R, n, d - 0.12, 0.024, 0.016);
          edgeStrip(out.mallNeonTeal, L, R, n, d - 0.23, 0.024, 0.016);
          edgeStrip(out.mallBrass, L, R, n, d - SLAB + 0.02, 0.028, 0.012);
        }
      }
      // 2. Polished brass base and capital collars on atrium pillars.
      if (getTile(level, cx, cz) === TILE.PILLAR) {
        const p = pillarInfo(level, cx, cz);
        const fy = floorAt(level, cx, cz);
        const top = d ? d - SLAB : ceilingAt(level, cx, cz);
        if (top - fy >= 2.2) {
          pillarCollar(out.mallBrass, p.x, p.z, p.radius, fy + 0.09, 0.09);
          pillarCollar(out.mallBrass, p.x, p.z, p.radius, top - 0.14, 0.07);
          pillarCollar(out.mallBrass, p.x, p.z, p.radius, top - 0.28, 0.035);
        }
      }
    }
  }

  // 3. Subtle neon accent trim running along each shopfront cornice (alternating warm pink / seafoam teal).
  for (const s of shopfronts(level)) {
    const neon = s.style % 2 === 0 ? out.mallNeonPink : out.mallNeonTeal;
    for (let x = s.x0; x <= s.x1; x++) {
      const z = s.z;
      const spans = openSpans(level, x, z - s.n);
      for (const sp of spans) {
        const head = Math.min(sp.lo + 2.65, sp.hi - 0.3);
        if (head < sp.lo + 0.5) continue;
        const fz = z + 0.5 + s.n * 0.506;
        beam(neon, [x + 0.01, head + 0.035, fz], [x + 0.99, head + 0.035, fz], 0.018, 0.018);
      }
    }
  }

  // 4. Inner concentric seafoam-teal neon ring + brass inner collar + hanging pastel banners around the dome.
  const roof = mallRoof(level);
  if (roof) {
    domeRing(out.mallNeonTeal, roof, roof.r - 0.14, roof.base - 0.03, 0.032, 0.032);
    domeRing(out.mallBrass, roof, roof.r + 0.04, roof.base - 0.18, 0.04, 0.04);
    addBanners(out, roof);
  }
  return out;
}
