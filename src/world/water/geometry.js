// Vannflaten som rene data. Posisjonene ligger i et lokalt XY-plan (normal +Z), slik
// three.js' Reflector/Refractor forventer – meshet roteres -90° om X og løftes til vannhøyden.
// Lokal (x, y) = verden (x, -z).
import { WATER_SURFACE } from '../../core/level.js';
import { floorAt } from '../../core/heights.js';
import { waterCell } from '../../core/pillar-water.js';
import { cornerShape, inWater } from '../../core/corners.js';
import { pillarContains } from '../../core/pillars.js';
import { seaCalm, seaRing, seaSpan } from '../sea.js';

const SUBDIVIDE = 2;
const UNLIT = [1, 1, 1, 0, 0, 0, 0];

/** 1 når alle ruter rundt punktet er vann, ellers 0 (demper forvrengning ved kanten). */
export function waterEdge(level, x, z) {
  if (pillarContains(level, x, z, .2)) return 0;
  for (const [ox, oz] of [
    [-0.25, -0.25],
    [0.25, -0.25],
    [-0.25, 0.25],
    [0.25, 0.25],
  ]) {
    if (!inWater(level, x + ox, z + oz)) return 0;
  }
  return 1;
}

/**
 * @returns {{ pos, light, flick, edge, depth, index, vertexCount, ring? }} ring: havet utenfor kartet (world/sea.js), samme format
 *          depth = vannsøylen under flaten i ruten (m), for dybdeavhengig farge.
 */
export function buildWaterData(level, field = null) {
  const out = { pos: [], light: [], flick: [], edge: [], depth: [], index: [], vertexCount: 0 };
  // Havet (world/sea.js): bølgene legger seg jevnt inn mot land, og vannet går videre utenfor kartet (out.ring).
  const calm = level.sea ? seaCalm(level) : null;
  const [sx0, sx1] = level.sea ? seaSpan(level) : [0, level.w]; // utenfor: ringen (world/sea.js)
  let column = 0;
  const vertex = (x, z, edgeOverride = null) => {
    out.pos.push(x, -z, 0);
    const s = field ? field.sample(x, WATER_SURFACE, z, 0, 1, 0) : UNLIT;
    out.light.push(s[0], s[1], s[2]);
    out.flick.push(s[3], s[4], s[5], s[6]);
    out.edge.push(edgeOverride ?? (calm ? calm(x, z) : waterEdge(level, x, z)));
    out.depth.push(column);
    return out.vertexCount++;
  };
  for (let cz = 0; cz < level.h; cz++) {
    for (let cx = 0; cx < level.w; cx++) {
      if (cx < sx0 || cx >= sx1) continue;
      const shape = cornerShape(level, cx, cz);
      if (shape?.water) {
        // Avrundet/skrå bassengkant: vannflate bare over vanndelen (shape.pool), dempet mot kanten.
        column = WATER_SURFACE - shape.wy;
        const [c, ...rest] = shape.pool;
        const ci = vertex(c[0], c[1]);
        for (let k = 0; k + 1 < rest.length; k++) {
          const [p, q] = [rest[k], rest[k + 1]];
          const cross = (p[0] - c[0]) * (c[1] - q[1]) - (c[1] - p[1]) * (q[0] - c[0]);
          const pi = vertex(p[0], p[1], 0);
          const qi = vertex(q[0], q[1], 0);
          out.index.push(...(cross >= 0 ? [ci, pi, qi] : [ci, qi, pi]));
        }
        continue;
      }
      if (!waterCell(level, cx, cz)) continue;
      column = WATER_SURFACE - floorAt(level, cx, cz);
      for (let j = 0; j < SUBDIVIDE; j++) {
        for (let i = 0; i < SUBDIVIDE; i++) {
          const x0 = cx + i / SUBDIVIDE;
          const x1 = cx + (i + 1) / SUBDIVIDE;
          const z0 = cz + j / SUBDIVIDE;
          const z1 = cz + (j + 1) / SUBDIVIDE;
          // Mot klokken sett fra +Z lokalt (= ovenfra i verden).
          const a = vertex(x0, z0);
          const b = vertex(x0, z1);
          const c = vertex(x1, z1);
          const d = vertex(x1, z0);
          out.index.push(a, b, c, a, c, d);
        }
      }
    }
  }
  if (calm) out.ring = seaRing(level, (x, z) => (field ? field.sample(x, WATER_SURFACE, z, 0, 1, 0) : UNLIT), calm);
  return out;
}
