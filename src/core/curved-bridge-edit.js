// Frihåndstegning av buede gangbroer i editoren:
// glatter ruter man drar med musa (Catmull-Rom + utjevning), finner høyde fra startplattformen
// eller brukerens høydevalg, åpner automatisk rette rekkverk der broen møter gulv/dekke i samme
// høyde, og gir uforanderlige legg-til/fjern-operasjoner for angre/gjør om. Ren logikk (ingen three.js).
import { TILE, getTile, inBounds, DECK_MAX } from './level.js';
import { topFloorAt, deckAt } from './heights.js';
import { compileBridge } from './curved-bridges.js';
import { pointInPolygon } from './corners.js';
import { pillarsTouchBox } from './pillars.js';

export const BRIDGE_EDIT = Object.freeze({
  MIN_Y: 0.5,
  MAX_Y: DECK_MAX,
  MIN_WIDTH: 2,
  MAX_WIDTH: 6,
  MIN_LEN: 1.8,
  STEP: 0.55,
  MAX_BRIDGES: 24,
  MAX_CELLS: 200,
  THICKNESS: 0.42,
});

const SIDES = [[0, -1], [0, 1], [-1, 0], [1, 0]];

/** Catmull-Rom gjennom rutemidtene + utjevning (holder endepunktene fast). */
function smoothPath(cells, step) {
  const c = cells.map(([x, z]) => [x + 0.5, z + 0.5]);
  const P = (i) => c[Math.max(0, Math.min(c.length - 1, i))];
  const dense = [];
  for (let i = 0; i < c.length - 1; i++) {
    const [p0, p1, p2, p3] = [P(i - 1), P(i), P(i + 1), P(i + 2)];
    for (let k = 0; k < 6; k++) {
      const t = k / 6;
      const [t2, t3] = [t * t, t * t * t];
      const f = (a, b, cc, d) => 0.5 * (2 * b + (-a + cc) * t + (2 * a - 5 * b + 4 * cc - d) * t2 + (-a + 3 * b - 3 * cc + d) * t3);
      dense.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  dense.push(c[c.length - 1]);
  let pts = resample(dense, step);
  for (let pass = 0; pass < 22; pass++) {
    const next = pts.map((p) => p.slice());
    for (let i = 1; i < pts.length - 1; i++) {
      next[i][0] = (pts[i - 1][0] + 2 * pts[i][0] + pts[i + 1][0]) / 4;
      next[i][1] = (pts[i - 1][1] + 2 * pts[i][1] + pts[i + 1][1]) / 4;
    }
    pts = next;
  }
  return resample(pts, step);
}

function resample(line, step) {
  const out = [line[0].slice()];
  let acc = 0;
  let next = step;
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1];
    const [bx, bz] = line[i];
    const d = Math.hypot(bx - ax, bz - az);
    while (d > 1e-6 && next <= acc + d) {
      const f = (next - acc) / d;
      out.push([ax + (bx - ax) * f, az + (bz - az) * f]);
      next += step;
    }
    acc += d;
  }
  const last = line[line.length - 1];
  const prev = out[out.length - 1];
  if (Math.hypot(last[0] - prev[0], last[1] - prev[1]) > 0.05) out.push(last.slice());
  return out;
}

/** Høyde på gulv/dekke i ruten som broen kan koble til i høyden y (eller høyeste over 0,5 m uten y). */
function landingHeight(level, x, z, targetY = null) {
  if (!inBounds(level, x, z)) return null;
  const t = getTile(level, x, z);
  if (t === TILE.WALL || t === TILE.WATER || t === TILE.PILLAR) return null;
  const d = deckAt(level, x, z);
  const f = topFloorAt(level, x, z);
  if (targetY !== null) {
    if (d && Math.abs(d - targetY) <= 0.45) return d;
    if (f >= 0.45 && Math.abs(f - targetY) <= 0.45) return f;
    return null;
  }
  if (d >= BRIDGE_EDIT.MIN_Y) return d;
  return f >= BRIDGE_EDIT.MIN_Y ? f : null;
}

/** Velger brohøyden: følger start- eller sluttplattformen hvis man starter/ender på et hevet gulv/dekke, ellers brukerens valg. */
export function resolveBridgeHeight(level, cells, fallbackY) {
  if (!cells?.length) return clampBridgeY(fallbackY);
  const [sx, sz] = cells[0];
  const hStart = landingHeight(level, sx, sz);
  if (hStart !== null) return hStart;
  const [ex, ez] = cells[cells.length - 1];
  const hEnd = landingHeight(level, ex, ez);
  if (hEnd !== null) return hEnd;
  return clampBridgeY(fallbackY);
}

export const clampBridgeY = (y) => Math.max(BRIDGE_EDIT.MIN_Y, Math.min(BRIDGE_EDIT.MAX_Y, Math.round(Number(y || 4) * 10) / 10));
export const clampBridgeWidth = (w) => Math.max(BRIDGE_EDIT.MIN_WIDTH, Math.min(BRIDGE_EDIT.MAX_WIDTH, Math.round(Number(w || 3))));

/** Sjekker om en tegnet bro er gyldig; returnerer feilmelding eller null. */
export function bridgeProblem(level, cells, { y, width }) {
  if (!cells || cells.length < 2) return 'Drag along the path of the curved bridge.';
  const pts = smoothPath(cells, BRIDGE_EDIT.STEP);
  let length = 0;
  for (let i = 1; i < pts.length; i++) length += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  if (length < BRIDGE_EDIT.MIN_LEN) return 'Drag a bit further to place a bridge.';
  for (const [cx, cz] of cells) {
    if (!inBounds(level, cx, cz)) return 'The bridge must stay inside the room.';
    const t = getTile(level, cx, cz);
    if (t === TILE.WALL || t === TILE.PILLAR || pillarsTouchBox(level, [cx, cz, cx + 1, cz + 1])) return 'A wall or pillar is in the way.';
  }
  const h = resolveBridgeHeight(level, cells, y);
  if (h < BRIDGE_EDIT.MIN_Y || h > BRIDGE_EDIT.MAX_Y) return 'Bridge height must be between 0.5 and 10 m.';
  if (width < BRIDGE_EDIT.MIN_WIDTH || width > BRIDGE_EDIT.MAX_WIDTH) return 'Invalid bridge width.';
  return null;
}

/** Bygger en ferdig bro-definisjon fra tegnede ruter (brukes både i forhåndsvisning, lagring og når broen legges til). */
export function buildFreeBridge(level, cells, { y = 4, width = 3, pillars = true } = {}) {
  const h = resolveBridgeHeight(level, cells, y);
  const w = clampBridgeWidth(width);
  const pts = smoothPath(cells, BRIDGE_EDIT.STEP);
  let len = 0;
  for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  // Åpne ender der broen starter eller slutter på et gulv/dekke i samme høyde (ellers rekkverk i fri ende).
  const [sx, sz] = cells[0];
  const [ex, ez] = cells[cells.length - 1];
  const openStart = landingHeight(level, sx, sz, h) !== null;
  const openEnd = landingHeight(level, ex, ez, h) !== null;
  const pillarCount = pillars && len >= 6 ? Math.min(6, Math.max(1, Math.floor(len / 9))) : 0;
  const pillarTs = Array.from({ length: pillarCount }, (_, k) => (k + 1) / (pillarCount + 1));
  return {
    kind: 'ribbon',
    y: h,
    halfWidth: w / 2,
    thickness: BRIDGE_EDIT.THICKNESS,
    points: pts.map(([x, z]) => [Math.round(x * 1000) / 1000, Math.round(z * 1000) / 1000]),
    cells: cells.map(([x, z]) => [x, z]),
    width: w,
    pillars: pillarTs,
    hasPillars: !!pillars,
    openEnds: [openStart, openEnd],
    length: len,
  };
}

/** Legger til en ny buet bro i rommet (uforanderlig liste for angre/gjør om). Returnerer true hvis lagt til. */
export function addBridge(level, cells, opts = {}) {
  if ((level.bridges?.length ?? 0) >= BRIDGE_EDIT.MAX_BRIDGES) return false;
  if (bridgeProblem(level, cells, { y: opts.y ?? 4, width: opts.width ?? 3 })) return false;
  const b = buildFreeBridge(level, cells, opts);
  delete b.length;
  level.bridges = [...(level.bridges ?? []), b];
  return true;
}

/** Indeksene til broene som dekker punktet (wx, wz). */
export function bridgesAt(level, wx, wz) {
  const out = [];
  (level.bridges ?? []).forEach((b, i) => {
    const c = compileBridge(b);
    if (pointInPolygon(c.hitOutline, wx, wz)) out.push(i);
  });
  return out;
}

/** Fjerner alle broer som dekker punktet (wx, wz). Returnerer antall fjernet. */
export function removeBridgesAt(level, wx, wz) {
  const hit = new Set(bridgesAt(level, wx, wz));
  if (!hit.size) return 0;
  level.bridges = level.bridges.filter((_, i) => !hit.has(i));
  return hit.size;
}

/**
 * Rutenettkanter («x,z,dx,dz») som en editor-tegnet buet bro går over i sin egen høyde:
 * rekkverk langs rette plattformkanter åpnes automatisk her, og kommer tilbake når broen slettes.
 */
export function bridgeOpenEdges(level) {
  const set = new Set();
  if (!level.bridges?.length) return set;
  for (const b of level.bridges) {
    if (b.westJoin || b.eastJoin || b.join) continue; // Noclip-broer bruker sine eksakte openEdges
    const c = compileBridge(b);
    const [x0, z0, x1, z1] = c.box;
    for (let z = Math.max(0, Math.floor(z0) - 1); z <= Math.min(level.h - 1, Math.ceil(z1)); z++) {
      for (let x = Math.max(0, Math.floor(x0) - 1); x <= Math.min(level.w - 1, Math.ceil(x1)); x++) {
        if (landingHeight(level, x, z, c.y) === null) continue;
        for (const [dx, dz] of SIDES) {
          const [mx, mz] = [x + 0.5 + dx * 0.5, z + 0.5 + dz * 0.5];
          if (pointInPolygon(c.hitOutline, mx, mz)) set.add(`${x},${z},${dx},${dz}`);
        }
      }
    }
  }
  return set;
}
