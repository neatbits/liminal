// Dønningene i bølgebassenget (Pool Day: kontrollbordet ved det store bassenget, view3d/wave-panel.js): ekte bølger som løfter
// vannflaten (vannets vertex-shader, world/water/shader.js), ikke bare lyset i den (de små bølgene). Samme formel her og i GLSL, så
// endene og den som svømmer, flyter på de samme bølgene som tegnes. Høyden er for amplitude 1; vannet ganger med uSwell (meter). Bølgene
// går langs +z, fra glassveggen mot solsengene, med en svakere bølge på skrå så de ikke er helt like. Ren logikk.

export const SWELL = Object.freeze({
  LEVELS: [
    { label: 'Off', amp: 0 },
    { label: 'Gentle', amp: 0.08 },
    { label: 'Strong', amp: 0.18 },
    { label: 'Big', amp: 0.32 },
    { label: 'Wildness', amp: 0.48, wild: true },
  ],
  MAIN: { dir: [0, 1], length: 7, speed: 2.4 }, // hovedbølgen: retning, bølgelengde (m), fart (m/s)
  SIDE: { dir: [0.6, 0.8], length: 4.3, speed: 1.8, share: 0.3 }, // den skrå, svakere bølgen
  // Kryssbølger i Wildness-modus: tre brattere bølger på kryss og tvers i ulike retninger og fart.
  CROSS: [
    { dir: [-0.82, 0.57], length: 5.2, speed: 3.1, share: 0.55 },
    { dir: [0.91, -0.41], length: 3.8, speed: 2.7, share: 0.45 },
    { dir: [-0.34, -0.94], length: 2.9, speed: 2.3, share: 0.35 },
  ],
  EDGE: 0.5, // m: så langt inn fra kanten bølgene dempes (de slår ikke over kanten) – som aEdge i vannet (world/water/geometry.js)
  EASE: 0.35, // per sekund: så fort bølgene bygger seg opp eller legger seg når man skifter
  DRIFT: 0.35, // m/s per meter amplitude: endene driver med bølgene
  // Havet (gen/sea.js, level.sea): de samme bølgene SCALE ganger lengre (og raskere, som dønninger på dypt vann: farten går som
  // roten av bølgelengden), AMP meter høye, og roligere de siste CALM meterne inn mot kaiene og bryggene (world/sea.js seaCalm).
  SEA: { AMP: 0.7, SCALE: 3, CALM: 6 },
});

const TAU = Math.PI * 2;
const phase = ({ dir, length, speed }, x, z, t) => (TAU / length) * (dir[0] * x + dir[1] * z - speed * t);
const CROSS_SUM = SWELL.CROSS.reduce((a, w) => a + w.share, 0);

/** Høyden (amplitude 1) i (x, z) ved tiden t. s: bølgelengdeskala; wild (0..1): kryssbølger (Wildness). */
export function swellAt(x, z, t, s = 1, wild = 0) {
  const { MAIN, SIDE, CROSS } = SWELL;
  [x, z, t] = [x / s, z / s, t / Math.sqrt(s)];
  let v = Math.sin(phase(MAIN, x, z, t)) + SIDE.share * Math.sin(phase(SIDE, x, z, t));
  let norm = 1 + SIDE.share;
  if (wild > 0) {
    for (const c of CROSS) v += wild * c.share * Math.sin(phase(c, x, z, t));
    norm += wild * CROSS_SUM * 0.72;
  }
  return v / norm;
}

/** Helningen [d/dx, d/dz] (amplitude 1). s og wild: som i swellAt. */
export function swellSlope(x, z, t, s = 1, wild = 0) {
  const { MAIN, SIDE, CROSS } = SWELL;
  [x, z, t] = [x / s, z / s, t / Math.sqrt(s)];
  const k = (w) => ((TAU / w.length) * Math.cos(phase(w, x, z, t))) / s;
  const [a, b] = [k(MAIN), k(SIDE) * SIDE.share];
  let gx = MAIN.dir[0] * a + SIDE.dir[0] * b;
  let gz = MAIN.dir[1] * a + SIDE.dir[1] * b;
  let norm = 1 + SIDE.share;
  if (wild > 0) {
    for (const c of CROSS) {
      const m = k(c) * c.share * wild;
      gx += c.dir[0] * m;
      gz += c.dir[1] * m;
    }
    norm += wild * CROSS_SUM * 0.72;
  }
  return [gx / norm, gz / norm];
}

/** 0 ved kanten av bassenget (rutene { x0, z0, x1, z1 }), 1 lenger inn enn EDGE – lineært, som vannets aEdge mellom hjørnene. */
export function edgeFade(x, z, { x0, z0, x1, z1 }) {
  const d = Math.min(x - x0, x1 + 1 - x, z - z0, z1 + 1 - z);
  return Math.min(1, Math.max(0, d / SWELL.EDGE));
}

/** Amplituden som glir mot målet (meter) over tid: legger seg og bygger seg opp jevnt. */
export function easeSwell(current, target, dt) {
  const step = SWELL.EASE * dt;
  return Math.abs(target - current) <= step ? target : current + Math.sign(target - current) * step;
}

const f = (v) => (Number.isInteger(v) ? v.toFixed(1) : String(v)); // GLSL: alltid flyttall

/** Samme bølger i GLSL: swellHeight(p, t, wild) og swellGrad(p, t, wild), p = verden (x, z). */
export const SWELL_GLSL = /* glsl */ `
float swellPhase(vec2 p, vec2 d, float len, float speed, float t) { return 6.2831853 / len * (dot(d, p) - speed * t); }
float swellHeight(vec2 p, float t, float wild) {
  float v = sin(swellPhase(p, vec2(${f(SWELL.MAIN.dir[0])}, ${f(SWELL.MAIN.dir[1])}), ${f(SWELL.MAIN.length)}, ${f(SWELL.MAIN.speed)}, t))
    + ${f(SWELL.SIDE.share)} * sin(swellPhase(p, vec2(${f(SWELL.SIDE.dir[0])}, ${f(SWELL.SIDE.dir[1])}), ${f(SWELL.SIDE.length)}, ${f(SWELL.SIDE.speed)}, t));
  float norm = ${f(1 + SWELL.SIDE.share)};
  if (wild > 0.0) {
    v += wild * (${SWELL.CROSS.map((c) => `${f(c.share)} * sin(swellPhase(p, vec2(${f(c.dir[0])}, ${f(c.dir[1])}), ${f(c.length)}, ${f(c.speed)}, t))`).join(' + ')});
    norm += wild * ${f(CROSS_SUM * 0.72)};
  }
  return v / norm;
}
vec2 swellGrad(vec2 p, float t, float wild) {
  vec2 dm = vec2(${f(SWELL.MAIN.dir[0])}, ${f(SWELL.MAIN.dir[1])}), ds = vec2(${f(SWELL.SIDE.dir[0])}, ${f(SWELL.SIDE.dir[1])});
  float a = 6.2831853 / ${f(SWELL.MAIN.length)} * cos(swellPhase(p, dm, ${f(SWELL.MAIN.length)}, ${f(SWELL.MAIN.speed)}, t));
  float b = 6.2831853 / ${f(SWELL.SIDE.length)} * cos(swellPhase(p, ds, ${f(SWELL.SIDE.length)}, ${f(SWELL.SIDE.speed)}, t)) * ${f(SWELL.SIDE.share)};
  vec2 g = dm * a + ds * b;
  float norm = ${f(1 + SWELL.SIDE.share)};
  if (wild > 0.0) {
    ${SWELL.CROSS.map((c, idx) => `vec2 dc${idx} = vec2(${f(c.dir[0])}, ${f(c.dir[1])}); g += dc${idx} * (6.2831853 / ${f(c.length)} * cos(swellPhase(p, dc${idx}, ${f(c.length)}, ${f(c.speed)}, t)) * ${f(c.share)} * wild);`).join('\n    ')}
    norm += wild * ${f(CROSS_SUM * 0.72)};
  }
  return g / norm;
}`;

/**
 * Hvordan noe som flyter, vipper på bølgen: helningen [gx, gz] (stigning per meter) og baugens retning yaw (fram = (sin yaw, cos yaw)) →
 * [pitch, roll] for rotation.set(pitch, yaw, roll, 'YXZ'): baugen opp når det stiger framover, og siden opp der det stiger til siden.
 */
export function waveTilt([gx, gz], yaw) {
  const ahead = gx * Math.sin(yaw) + gz * Math.cos(yaw);
  const side = gx * Math.cos(yaw) - gz * Math.sin(yaw);
  return [-Math.atan(ahead), Math.atan(side)];
}
/** Bølgene i et rom (level.waves: 0–4, Waves i sidepanelet i editoren; havet: SWELL.SEA): amplituden i meter. */
export function roomSwell(level) {
  return level?.sea ? SWELL.SEA.AMP : SWELL.LEVELS[level?.waves ?? 0]?.amp ?? 0;
}

/** Kryssbølge-faktor (0..1) for rommet: 1 i Wildness-modus (level.waves = 4 eller level.wildWaves). */
export const roomWild = (level) => (level?.wildWaves || SWELL.LEVELS[level?.waves ?? 0]?.wild ? 1 : 0);

/** Hvor mange ganger lengre bølgene i rommet er enn i bassenget (swellAt s): havet har lange dønninger. */
export const roomScale = (level) => (level?.sea ? SWELL.SEA.SCALE : 1);

/** Som edgeFade, men for vann av alle former: 0 inntil en rute som ikke er vann, 1 lenger inn enn EDGE (de åtte naborutene). */
export function waterFade(isWater, x, z) {
  const [cx, cz] = [Math.floor(x), Math.floor(z)];
  let d = SWELL.EDGE;
  for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
    if (isWater(cx + dx, cz + dz)) continue;
    const qx = Math.max(cx + dx, Math.min(cx + dx + 1, x)), qz = Math.max(cz + dz, Math.min(cz + dz + 1, z)); // nærmeste punkt i ruten
    d = Math.min(d, Math.hypot(x - qx, z - qz));
  }
  return d / SWELL.EDGE;
}