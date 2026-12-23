// Havet (gen/sea.js, level.sea): bølgene legger seg inn mot kaiene og bryggene (seaCalm), og vannet går videre forbi kartet til
// horisonten (seaRing: en ring av vannflate rundt kartet, tettest inntil og glissen langt ute, der disen har tatt alt). Kanten av
// kartet er hav, ikke land (seaWater). Samme høyde for vannet, båten og den som svømmer (seaHeight). Ren logikk.
import { TILE, WATER_SURFACE } from '../core/level.js';
import { footprintCells } from '../core/object-pose.js';
import { OBJECTS } from '../core/objects.js';
import { SWELL, swellAt } from './swell.js';

export const SEA_BASIN = { X0: -110, X1: 230, Z0: -140, Z1: 58.9 }; // indre grenser for det seilbare havbassenget (fysisk stengt av moloer og sørlig kaimur)

export const SEA_RING = {
  OUT: 420, // m ut fra kartet
  STEPS: [1, 2, 3, 4, 6, 8, 10, 13, 16, 20, 25, 31, 38, 47, 58, 72, 90, 112, 140, 175, 220, 280, 350, 420], // m ut: linjene i ringen
  SPAN: 2, // m mellom linjene langs kartet
  DEPTH: 30, // m: vannet under ringen (for den enkle vannmodusen)
  BED: '#1c2427', // bunnen under ringen, like dypt som havet på kartet
};

/**
 * Der vannet på kartet slutter og ringen tar over, i x: [x0, x1]. I Noclip (level.edge) ved kanten der gangene står: den er usynlig
 * vegg langs hele kartet (gen/zones.js), og ytterst klippes området (world/clip.js) – ringen klippes ikke, og dekker det. Ellers sto
 * det en lys stripe uten vann langs kaien.
 */
export function seaSpan(level) {
  const e = level.edge || 1;
  return [e, level.w - e];
}

/** Er ruten hav? Kanten av kartet regnes som hav (havet går videre utenfor), også kanten der gangene står (level.edge, seaSpan). */
export function seaWater(level, x, z) {
  if (x < 0 || z < 0 || x >= level.w || z >= level.h) return true;
  if (level.edge && (x < level.edge || x >= level.w - level.edge)) return true;
  if (x === 0 || z === 0 || x === level.w - 1 || z === level.h - 1) return true;
  return level.tiles[z * level.w + x] === TILE.WATER;
}

/** Kan båten være i (x, z)? Åpent hav ut til de ytre betongmoloene (SEA_BASIN) og kaimuren i sør, unntatt på kaiene. */
export function seaOpen(level, x, z) {
  if (x <= SEA_BASIN.X0 || x >= SEA_BASIN.X1 || z <= SEA_BASIN.Z0 || z >= SEA_BASIN.Z1) return false;
  const gx = Math.floor(x), gz = Math.floor(z);
  if (gx >= 1 && gx < level.w - 1 && gz >= 1 && gz < level.h - 1) return level.tiles[gz * level.w + gx] === TILE.WATER;
  if (gz >= 1 && gz < level.h - 1 && (gx === 0 || gx === level.w - 1)) {
    const inward = gx === 0 ? 1 : level.w - 2;
    if (level.tiles[gz * level.w + inward] !== TILE.WATER) return false;
  }
  return true;
}

const calms = new WeakMap();

/**
 * Hvor fullt bølgene står i (x, z): 0 inntil kaien eller en brygge, 1 lenger ut enn SWELL.SEA.CALM. Avstanden til nærmeste
 * rute som ikke er hav (eller står under en brygge) regnes ut én gang per rom, midt i hver rute, og glir mellom rutene; utenfor
 * kartet legges avstanden ut til kanten til.
 */
export function seaCalm(level) {
  if (calms.has(level)) return calms.get(level);
  const { w, h } = level;
  const land = footprintCells({ ...level, objects: level.objects.filter((o) => OBJECTS[o.id]?.sink != null) }); // bryggene og holmen
  const d = new Float32Array(w * h).fill(1e6);
  for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) if (!seaWater(level, x, z) || land.has(z * w + x)) d[z * w + x] = 0;
  // To strøk (fram og tilbake) med avstand 1 rett og √2 på skrå: nær nok den virkelige avstanden.
  const R = Math.SQRT2;
  const pass = (z, x, steps) => {
    let best = d[z * w + x];
    for (const [dx, dz, c] of steps) {
      const [nx, nz] = [x + dx, z + dz];
      if (nx >= 0 && nz >= 0 && nx < w && nz < h) best = Math.min(best, d[nz * w + nx] + c);
    }
    d[z * w + x] = best;
  };
  const back = [[-1, 0, 1], [0, -1, 1], [-1, -1, R], [1, -1, R]];
  const ahead = [[1, 0, 1], [0, 1, 1], [1, 1, R], [-1, 1, R]];
  for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) pass(z, x, back);
  for (let z = h - 1; z >= 0; z--) for (let x = w - 1; x >= 0; x--) pass(z, x, ahead);
  const at = (x, z) => d[Math.min(h - 1, Math.max(0, z)) * w + Math.min(w - 1, Math.max(0, x))];
  const waterfront = Boolean(level.sea?.waterfront);
  const calm = (x, z) => {
    // Utenfor kartet: avstanden ut til kanten pluss avstanden der (langs sørsiden med byen er z >= h - 1 alltid land).
    const [cx, cz] = [Math.min(w, Math.max(0, x)), Math.min(h, Math.max(0, z))];
    const out = Math.hypot(x - cx, z - cz);
    const [u, v] = [cx - 0.5, cz - 0.5];
    const [i, j] = [Math.floor(u), Math.floor(v)];
    const [fu, fv] = [u - i, v - j];
    let near = (at(i, j) * (1 - fu) + at(i + 1, j) * fu) * (1 - fv) + (at(i, j + 1) * (1 - fu) + at(i + 1, j + 1) * fu) * fv;
    if (waterfront) near = Math.min(near + out, Math.max(0, h - 1 - z));
    else near += out;
    const t = Math.min(1, Math.max(0, (near - 0.5) / SWELL.SEA.CALM));
    return t * t * (3 - 2 * t);
  };
  calms.set(level, calm);
  return calm;
}

/** Vannflaten i (x, z) ved tiden t (samme tid som vannet, uTime): dønningene, roligere inn mot land. */
export function seaHeight(level, t) {
  const calm = seaCalm(level);
  const { AMP, SCALE } = SWELL.SEA;
  return (x, z) => WATER_SURFACE + AMP * calm(x, z) * swellAt(x, z, t, SCALE);
}

/**
 * Ringen av hav rundt kartet, som vanndata (world/water/geometry.js buildWaterData): fra innsiden av kanten (i x: seaSpan) og SEA_RING.OUT ut.
 * light(x, z) → [r, g, b] (lyset i vannhøyden; tas fra nærmeste punkt inne på kartet), calm: seaCalm.
 */
export function seaRing(level, light, calm) {
  const out = { pos: [], light: [], flick: [], edge: [], depth: [], index: [], vertexCount: 0 };
  const [[x0, x1], z0, z1] = [seaSpan(level), 1, level.h - 1];
  const along = (a, b) => {
    const n = Math.max(1, Math.round((b - a) / SEA_RING.SPAN));
    return Array.from({ length: n + 1 }, (_, k) => a + ((b - a) * k) / n);
  };
  const xs = [...SEA_RING.STEPS.slice().reverse().map((s) => x0 - s), ...along(x0, x1), ...SEA_RING.STEPS.map((s) => x1 + s)];
  // Med betongbyen langs sørsiden (waterfront) slutter havet ved kaimuren (z1) – ingen bølger inne i byen.
  const south = level.sea?.waterfront ? [] : SEA_RING.STEPS.map((s) => z1 + s);
  const zs = [...SEA_RING.STEPS.slice().reverse().map((s) => z0 - s), ...along(z0, z1), ...south];
  const ids = new Map();
  const vertex = (x, z) => {
    const key = `${x},${z}`;
    if (ids.has(key)) return ids.get(key);
    out.pos.push(x, -z, 0);
    const [r, g, b] = light(Math.min(level.w - 1.5, Math.max(1.5, x)), Math.min(z1 - 0.5, Math.max(z0 + 0.5, z)));
    out.light.push(r, g, b);
    out.flick.push(0, 0, 0, 0);
    out.edge.push(calm(x, z));
    out.depth.push(SEA_RING.DEPTH);
    ids.set(key, out.vertexCount);
    return out.vertexCount++;
  };
  for (let j = 0; j + 1 < zs.length; j++) {
    for (let i = 0; i + 1 < xs.length; i++) {
      const [a, b, c, e] = [xs[i], xs[i + 1], zs[j], zs[j + 1]];
      if (a >= x0 && b <= x1 && c >= z0 && e <= z1) continue; // selve kartet har sitt eget vann
      const [p, q, r, s] = [vertex(a, c), vertex(a, e), vertex(b, e), vertex(b, c)];
      out.index.push(p, q, r, p, r, s); // mot klokken sett ovenfra, som buildWaterData
    }
  }
  // Bunnen under ringen (world/water/water.js bed): like dypt som havet på kartet, så vannet ser likt ut overalt.
  const deep = Math.max(...level.depths) / 10;
  const bedZ1 = level.sea?.waterfront ? z1 : z1 + SEA_RING.OUT;
  out.bed = { rect: [x0 - SEA_RING.OUT, z0 - SEA_RING.OUT, x1 + SEA_RING.OUT, bedZ1], y: -deep - 0.02, color: SEA_RING.BED };
  return out;
}
