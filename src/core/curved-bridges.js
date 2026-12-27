// Buede gangbroer og balkonger (f.eks. minigolfen på nivå 94 og ballsalen på nivå 70):
// ren geometri, høydeoppslag, kollisjon og åpne rutenettkanter uten three.js.
// En bro ligger i `level.bridges` som vanlige JSON-data (tåler worker-kopiering):
//   kind: 'ribbon' – buet gangbro mellom to rette avsatser (vest → øst)
//   kind: 'bow'    – buet utstikker-balkong langs en rett gallerikant (nord/sør)
import { pointInPolygon } from './corners.js';

export const BRIDGE_INSET = 0.05; // samsvarer med INSET i world/railings.js
const RAIL_RADIUS = 0.045;
const PILLAR_R = 0.22;
const DECK_SNAP = 0.5; // samsvarer med DECK_SNAP i core/heights.js

const cache = new WeakMap();
const unit2 = (x, z) => { const l = Math.hypot(x, z); return l > 1e-9 ? [x / l, z / l] : [1, 0]; };

/**
 * Jevnt buet gangbro fra xStart til xEnd langs midtlinjen zAt(t), t ∈ [0, 1].
 * zAt bør ha flat tangent i endene og zAt(0/1) ± halfWidth på heltall, så skjøten mot avsatsene blir tett.
 */
export function makeRibbonBridge({
  y, halfWidth = 2.5, thickness = 0.42, xStart, xEnd, zAt, segments = 64,
  pillars = [0.25, 0.5, 0.75], fasciaV = null,
}) {
  const points = Array.from({ length: segments + 1 }, (_, i) => {
    const t = i / segments;
    return [xStart + (xEnd - xStart) * t, zAt(t)];
  });
  const [westX, eastX] = [Math.round(xStart) - 1, Math.round(xEnd)];
  const [w0, w1] = [Math.round(points[0][1] - halfWidth), Math.round(points[0][1] + halfWidth) - 1];
  const [e0, e1] = [Math.round(points[segments][1] - halfWidth), Math.round(points[segments][1] + halfWidth) - 1];
  const openEdges = [];
  for (let z = w0; z <= w1; z++) openEdges.push(`${westX},${z},1,0`);
  for (let z = e0; z <= e1; z++) openEdges.push(`${eastX},${z},-1,0`);
  const bridge = {
    kind: 'ribbon', y, halfWidth, thickness, points, pillars,
    westJoin: { x: westX, z0: w0, z1: w1 }, eastJoin: { x: eastX, z0: e0, z1: e1 },
    ...(fasciaV !== null ? { fasciaV } : {}),
  };
  return { bridge, openEdges };
}

/** Jevnt buet balkong ut fra en rett gallerikant langs z = zEdge (cx ± rx på heltall). */
export function makeBowBalcony({
  y, thickness = 0.48, cx, zEdge, rx = 4.5, rz = 3.2, dir = 1, segments = 24, fasciaV = null,
}) {
  const joinZ = dir > 0 ? Math.round(zEdge) - 1 : Math.round(zEdge);
  const [x0, x1] = [Math.round(cx - rx), Math.round(cx + rx) - 1];
  const openEdges = [];
  for (let x = x0; x <= x1; x++) openEdges.push(`${x},${joinZ},0,${dir}`);
  const bridge = {
    kind: 'bow', y, thickness, cx, zEdge, rx, rz, dir, segments,
    join: { z: joinZ, x0, x1, dz: dir }, ...(fasciaV !== null ? { fasciaV } : {}),
  };
  return { bridge, openEdges };
}

/** Fest bro/balkong til nivået og åpne de tilhørende rette rekkverkskantene. */
export function attachBridge(level, { bridge, openEdges }) {
  level.bridges = [...(level.bridges ?? []), bridge];
  if (openEdges?.length) level.openEdges = [...(level.openEdges ?? []), ...openEdges];
  return bridge;
}

/** Regner ut (og bufrer) dekke-polygon, kantpunkter, normaler, rekkverkslinjer og søyler for en bro. */
export function compileBridge(bridge) {
  const hit = cache.get(bridge);
  if (hit) return hit;
  const compiled = bridge.kind === 'bow' ? compileBow(bridge) : compileRibbon(bridge);
  cache.set(bridge, compiled);
  return compiled;
}

function compileRibbon(b) {
  const { points: pts, halfWidth: hw } = b;
  const n = pts.length;
  const [left, right, leftN, rightN] = [[], [], [], []];
  for (let i = 0; i < n; i++) {
    const [tx, tz] = (i === 0 && b.westJoin) || (i === n - 1 && b.eastJoin)
      ? [1, 0]
      : unit2(pts[Math.min(n - 1, i + 1)][0] - pts[Math.max(0, i - 1)][0], pts[Math.min(n - 1, i + 1)][1] - pts[Math.max(0, i - 1)][1]);
    const [nl, nr] = [[tz, -tx], [-tz, tx]];
    leftN.push(nl);
    rightN.push(nr);
    left.push([pts[i][0] + nl[0] * hw, pts[i][1] + nl[1] * hw]);
    right.push([pts[i][0] + nr[0] * hw, pts[i][1] + nr[1] * hw]);
  }
  const openEnds = b.openEnds ?? [true, true];
  const insetSide = (edge, normals) => {
    const out = edge.map((p, i) => [p[0] - normals[i][0] * BRIDGE_INSET, p[1] - normals[i][1] * BRIDGE_INSET]);
    // Koble sømløst inn i avsatsens hjørnestolpe ved skjøtene.
    if (b.westJoin) out[0] = [edge[0][0] - BRIDGE_INSET, edge[0][1]];
    if (b.eastJoin) out[n - 1] = [edge[n - 1][0] + BRIDGE_INSET, edge[n - 1][1]];
    return { pts: out, normals, freeEnds: [!b.westJoin && !b.eastJoin && !openEnds[0], !b.westJoin && !b.eastJoin && !openEnds[1]] };
  };
  const rails = [insetSide(left, leftN), insetSide(right, rightN)];
  // Lukket ende i fri luft får et eget enderekkverk så spilleren ikke går utfor.
  const endTan0 = unit2(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]);
  const endTan1 = unit2(pts[n - 1][0] - pts[n - 2][0], pts[n - 1][1] - pts[n - 2][1]);
  if (!openEnds[0]) {
    const n0 = [-endTan0[0], -endTan0[1]];
    rails.push({
      pts: [
        [left[0][0] - leftN[0][0] * BRIDGE_INSET - n0[0] * BRIDGE_INSET, left[0][1] - leftN[0][1] * BRIDGE_INSET - n0[1] * BRIDGE_INSET],
        [right[0][0] - rightN[0][0] * BRIDGE_INSET - n0[0] * BRIDGE_INSET, right[0][1] - rightN[0][1] * BRIDGE_INSET - n0[1] * BRIDGE_INSET],
      ],
      normals: [n0, n0],
    });
  }
  if (!openEnds[1]) {
    const n1 = [endTan1[0], endTan1[1]];
    rails.push({
      pts: [
        [left[n - 1][0] - leftN[n - 1][0] * BRIDGE_INSET - n1[0] * BRIDGE_INSET, left[n - 1][1] - leftN[n - 1][1] * BRIDGE_INSET - n1[1] * BRIDGE_INSET],
        [right[n - 1][0] - rightN[n - 1][0] * BRIDGE_INSET - n1[0] * BRIDGE_INSET, right[n - 1][1] - rightN[n - 1][1] * BRIDGE_INSET - n1[1] * BRIDGE_INSET],
      ],
      normals: [n1, n1],
    });
  }
  const outline = [...left, ...right.slice().reverse()];
  // Utvid treffpolygonet 2 cm langs åpne ender så skjøten aldri har et flyttalls-hull i groundAt.
  const pad = (p, i) => {
    if (i === 0 && (b.westJoin || openEnds[0])) return [p[0] - endTan0[0] * 0.02, p[1] - endTan0[1] * 0.02];
    if (i === n - 1 && (b.eastJoin || openEnds[1])) return [p[0] + endTan1[0] * 0.02, p[1] + endTan1[1] * 0.02];
    return p;
  };
  const hitOutline = [...left.map(pad), ...right.map(pad).reverse()];
  const pillars = (b.pillars ?? []).map((t) => {
    const f = Math.max(0, Math.min(1, t)) * (n - 1);
    const i = Math.min(n - 2, Math.floor(f));
    const u = f - i;
    return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u, PILLAR_R];
  });
  return {
    kind: 'ribbon', y: b.y, thickness: b.thickness ?? 0.42, fasciaV: b.fasciaV ?? null, openEnds,
    left, right, leftN, rightN, rails, outline, hitOutline, pillars, box: bounds(hitOutline),
    caps: [!b.westJoin, !b.eastJoin], lift: !!b.cells,
  };
}

function compileBow(b) {
  const { cx, zEdge, rx, rz, dir, segments = 24 } = b;
  const [arc, arcN] = [[], []];
  for (let i = 0; i <= segments; i++) {
    const th = Math.PI * (1 - i / segments);
    const [c, s] = [Math.cos(th), Math.sin(th)];
    arc.push([cx + c * rx, zEdge + dir * s * rz]);
    arcN.push(unit2(c / rx, (dir * s) / rz));
  }
  const railPts = [
    [cx - rx, zEdge - dir * BRIDGE_INSET],
    ...arc.map((p, i) => [p[0] - arcN[i][0] * BRIDGE_INSET, p[1] - arcN[i][1] * BRIDGE_INSET]),
    [cx + rx, zEdge - dir * BRIDGE_INSET],
  ];
  const hitOutline = [[cx - rx, zEdge - dir * 0.02], ...arc, [cx + rx, zEdge - dir * 0.02]];
  return {
    kind: 'bow', y: b.y, thickness: b.thickness ?? 0.48, fasciaV: b.fasciaV ?? null,
    center: [cx, zEdge], dir, arc, arcN,
    rails: [{ pts: railPts, normals: [[-1, 0], ...arcN, [1, 0]] }],
    outline: arc, hitOutline, pillars: [], box: bounds(hitOutline),
  };
}

function bounds(poly) {
  let [minX, minZ, maxX, maxZ] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, z] of poly) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
  return [minX, minZ, maxX, maxZ];
}

const inBox = (box, x, z, pad = 0) => x >= box[0] - pad && x <= box[2] + pad && z >= box[1] - pad && z <= box[3] + pad;

function closestSeg(ax, az, bx, bz, x, z) {
  const [ex, ez] = [bx - ax, bz - az];
  const l2 = ex * ex + ez * ez;
  const f = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / l2)) : 0;
  return [ax + ex * f, az + ez * f];
}

function distToPolyline(pts, x, z) {
  let best = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const [qx, qz] = closestSeg(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], x, z);
    const d = Math.hypot(x - qx, z - qz);
    if (d < best) best = d;
  }
  return best;
}

/** Høyden til et buet brodekke i (x, z) for den som står i høyden y (eller null utenfor broen). */
export function bridgeGroundAt(level, x, z, y = null) {
  if (!level.bridges?.length) return null;
  let best = null;
  for (const b of level.bridges) {
    if (y !== null && y < b.y - DECK_SNAP) continue;
    const c = compileBridge(b);
    if (inBox(c.box, x, z, 0.02) && pointInPolygon(c.hitOutline, x, z) && (best === null || b.y > best)) best = b.y;
  }
  return best;
}

/** Undersiden av et buet brodekke over hodet når man går under broen, ellers null. */
export function bridgeHeadAt(level, x, z, y) {
  if (!level.bridges?.length) return null;
  let low = null;
  for (const b of level.bridges) {
    if (y >= b.y - DECK_SNAP) continue;
    const c = compileBridge(b);
    if (!inBox(c.box, x, z, 0.02) || !pointInPolygon(c.hitOutline, x, z)) continue;
    const under = c.y - c.thickness;
    if (low === null || under < low) low = under;
  }
  return low;
}

/** Er sentrum av ruten (cx, cz) gangbart på en buet bro med klaring til rekkverkene? (Brukes av zone-paths og noclip-bot.) */
export function bridgeCellHeight(level, cx, cz, margin = 0.34) {
  if (!level.bridges?.length) return null;
  const [x, z] = [cx + 0.5, cz + 0.5];
  for (const b of level.bridges) {
    const c = compileBridge(b);
    if (inBox(c.box, x, z) && pointInPolygon(c.hitOutline, x, z) && c.rails.every((r) => distToPolyline(r.pts, x, z) >= margin)) return c.y;
  }
  return null;
}

/** Kollisjon mot buede rekkverk (oppe på broen) og støttesøyler (nede under broen). */
export function pushFromBridges(level, x, z, r, base) {
  if (!level.bridges?.length) return [x, z];
  for (const b of level.bridges) {
    const c = compileBridge(b);
    if (!inBox(c.box, x, z, r + 0.25)) continue;
    if (base === null || (base >= c.y - 0.55 && base <= c.y + 1.75)) {
      const min = r + RAIL_RADIUS;
      for (const rail of c.rails) {
        const pts = rail.pts;
        for (let i = 0; i < pts.length - 1; i++) {
          const [qx, qz] = closestSeg(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], x, z);
          const [dx, dz] = [x - qx, z - qz];
          const d = Math.hypot(dx, dz);
          if (d >= min) continue;
          if (d > 1e-9) { x += (dx / d) * (min - d); z += (dz / d) * (min - d); }
          else { x -= rail.normals[i][0] * min; z -= rail.normals[i][1] * min; }
        }
      }
    }
    if (base !== null && base < c.y - c.thickness) {
      for (const [px, pz, pr] of c.pillars) {
        const [dx, dz] = [x - px, z - pz];
        const d = Math.hypot(dx, dz);
        if (d < r + pr && d > 1e-9) { x += (dx / d) * (r + pr - d); z += (dz / d) * (r + pr - d); }
      }
    }
  }
  return [x, z];
}
