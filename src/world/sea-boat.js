// Båten på havet (gen/sea.js, level.sea.boat; modellen `boat`, baugen mot +z): roret og gassen, skroget som støter i kaien og
// bryggene, og hvordan den ligger på bølgene – stamper, ruller og hever seg etter vannet under baugen, akterenden og sidene, litt
// etter (den er tung). Om bord går man nær skroget; i land går man der det er kai eller brygge inntil. view3d/sea-boat.js styrer den.
// Retningen: fram = (sin yaw, cos yaw), som lekebåten (world/duck-motion.js). Ren logikk.
export const SEA_BOAT = {
  LENGTH: 6.9, // m
  BEAM: 3.8, // m: skroget (uten fendrene)
  DRAFT: 1.0, // m: vannlinjen over kjølen (bunnen av modellen): det meste av den røde bunnen under vann; vannet inne i skroget klippes (HULL_CLIP)
  DECK: 1.06, // m: dørken (gulvet i styrehuset og på dekket) over kjølen
  HELM: [0.25, -0.22], // [til babord, fram] m fra midten: der man står, inne i styrehuset bak rattet (på babord side av pulten, 0,4 m foran)
  SPEED: 5.5, // m/s med full gass
  BACK: 1.4, // m/s bakover
  ACCEL: 0.55, // per sekund: så fort farten glir mot gassen
  TURN: 0.5, // rad/s med fullt ror i god fart
  GRIP: 2.5, // m/s: under det svinger den mindre (roret trenger vann forbi)
  BUMP: 0.25, // så mye av farten som blir igjen (bakover) etter et støt
  REACH: 2.2, // m fra skroget: E går om bord
  ASHORE: 2.2, // m ut fra skroget: så langt unna kan kaien eller bryggen være for å gå i land
  INERTIA: 2.2, // per sekund: så fort den følger bølgene
};

export const HULL_BINS = 16; // skiver langs båten der vannlinjen måles (waterline)
export const HULL_SHAPE = { LEVELS: 6, STEP: 0.2 }; // høydene rundt vannlinjen der formen måles (hullShape): ±0,5 m

// Skroget sett ovenfra: [babord, fram] (m). Baugen spiss, akterenden butt.
export const HULL = [[0, 3.4], [1.1, 2.6], [-1.1, 2.6], [1.7, 1.3], [-1.7, 1.3], [1.9, -0.4], [-1.9, -0.4], [1.8, -2.2], [-1.8, -2.2], [1.4, -3.3], [-1.4, -3.3]];

/** Et punkt [babord, fram] på båten i verden: [x, z]. */
export function onBoat(b, [side, ahead]) {
  const [s, c] = [Math.sin(b.yaw), Math.cos(b.yaw)];
  return [b.x + s * ahead + c * side, b.z + c * ahead - s * side];
}

/** En ny båt: { x, z, yaw } fra rommet, uten fart, i vannflaten. */
export function seaBoat({ x, z, yaw }, surface = 0) {
  return { x, z, yaw, v: 0, heave: surface, pitch: 0, roll: 0 };
}

const stuck = (b, open) => HULL.reduce((n, p) => n + (open(...onBoat(b, p)) ? 0 : 1), 0);

/**
 * Ett steg med roret: helm = { throttle: −1..1 (W/S), steer: −1..1 (positiv: mot babord, A) }. open(x, z): er det hav der (ikke kai,
 * brygge eller kanten). Støter skroget, blir den stående, og farten snus og dempes. Returnerer farten i støtet (0 uten).
 */
export function steerSea(b, helm, dt, open) {
  const { SPEED, BACK, ACCEL, TURN, GRIP, BUMP } = SEA_BOAT;
  const target = helm.throttle >= 0 ? helm.throttle * SPEED : helm.throttle * BACK;
  b.v += (target - b.v) * Math.min(1, dt * ACCEL);
  const grip = Math.max(0.15, Math.min(1, Math.abs(b.v) / GRIP));
  const before = { x: b.x, z: b.z, yaw: b.yaw };
  const was = stuck(b, open);
  b.yaw += helm.steer * TURN * grip * (b.v < -0.05 ? -1 : 1) * dt;
  b.x += Math.sin(b.yaw) * b.v * dt;
  b.z += Math.cos(b.yaw) * b.v * dt;
  const now = stuck(b, open);
  if (!now || now < was) return 0; // fritt – eller på vei ut av noe den sto fast i
  Object.assign(b, before);
  const hit = Math.abs(b.v);
  b.v = -b.v * BUMP;
  return hit;
}

/**
 * Båten på bølgene: height(x, z) er vannflaten (world/sea.js seaHeight). Hiv etter snittet under skroget, stamping etter baugen mot
 * akterenden og rulling etter babord mot styrbord – glidende mot det, så den ikke rykker. Vinklene er for rotation.set(pitch, yaw,
 * roll, 'YXZ'): baugen opp er negativ pitch (som world/swell.js waveTilt), babord opp er positiv roll.
 */
export function floatSea(b, height, dt) {
  const h = (p) => height(...onBoat(b, p));
  const [L, B] = [SEA_BOAT.LENGTH * 0.42, SEA_BOAT.BEAM * 0.5];
  const [bow, stern, port, star, mid] = [h([0, L]), h([0, -L]), h([B, 0]), h([-B, 0]), h([0, 0])];
  const k = Math.min(1, dt * SEA_BOAT.INERTIA);
  b.heave += ((bow + stern + port + star + 2 * mid) / 6 - b.heave) * k;
  b.pitch += (-Math.atan((bow - stern) / (2 * L)) - b.pitch) * k;
  b.roll += (Math.atan((port - star) / (2 * B)) - b.roll) * k;
}

/**
 * Skrogets form der vannet skjærer det: i bins + 1 punkter langs båten (fra akterenden til baugen) halve bredden (m), der trekantene i
 * skroget krysser høyden y – hver trekant gir et linjestykke, og bredden i et punkt er det bredeste stykket som går over det. parts:
 * [{ pos, index }] i båtens mål (x til babord, y opp fra kjølen, z fram), som modellen etter world/objects.js loadModel. length: halve
 * lengden (ellers målt). Returnerer { half, widths } – det vannet klippes etter (world/water/shader.js uHull).
 */
export function waterline(parts, y, bins = HULL_BINS, length = null) {
  const segments = hullCut(parts, y);
  let half = length ?? 0;
  if (length == null) for (const s of segments) half = Math.max(half, Math.abs(s[0][1]), Math.abs(s[1][1]));
  const widths = new Float32Array(bins + 1);
  if (!half) return { half: 0, widths };
  for (const [[ax, az], [bx, bz]] of segments) {
    const [k0, k1] = [az, bz].map((z) => ((z / half) * 0.5 + 0.5) * bins).sort((p, q) => p - q);
    for (let k = Math.max(0, Math.ceil(k0)); k <= Math.min(bins, Math.floor(k1)); k++) {
      const z = (k / bins - 0.5) * 2 * half;
      const x = bz === az ? Math.max(Math.abs(ax), Math.abs(bx)) : Math.abs(ax + ((bx - ax) * (z - az)) / (bz - az));
      widths[k] = Math.max(widths[k], x);
    }
  }
  return { half, widths };
}


/**
 * Skrogets form i HULL_LEVELS høyder rundt vannlinjen (fra kjølen: y0, y0 + dy, …), med samme lengde: { half, y0, dy, widths } der
 * widths[nivå · (HULL_BINS + 1) + skive]. I en bølgedal ligger vannet lavere på skroget, der det er smalere – vannet klippes etter
 * høyden det har der (world/water/shader.js), ellers sto det et hull i vannet langs siden.
 */
export function hullShape(parts) {
  const { DRAFT, LEVELS, STEP } = { ...SEA_BOAT, ...HULL_SHAPE };
  const y0 = DRAFT - STEP * ((LEVELS - 1) / 2);
  const ys = Array.from({ length: LEVELS }, (_, k) => y0 + k * STEP);
  let half = 0;
  for (const y of ys) for (const s of hullCut(parts, y)) half = Math.max(half, Math.abs(s[0][1]), Math.abs(s[1][1]));
  const widths = new Float32Array(LEVELS * (HULL_BINS + 1));
  ys.forEach((y, k) => widths.set(waterline(parts, y, HULL_BINS, half).widths, k * (HULL_BINS + 1)));
  return { half, y0, dy: STEP, widths };
}

/** Der trekantene i skroget krysser høyden y: et linjestykke [[x, z], [x, z]] per trekant som går gjennom den. */
function hullCut(parts, y) {
  const out = [];
  for (const { pos, index } of parts) {
    const n = index ? index.length : pos.length / 3;
    const at = (k) => (index ? index[k] : k) * 3;
    for (let t = 0; t + 2 < n; t += 3) {
      const v = [at(t), at(t + 1), at(t + 2)].map((i) => [pos[i], pos[i + 1], pos[i + 2]]);
      const pts = [];
      for (let e = 0; e < 3; e++) {
        const [a, b] = [v[e], v[(e + 1) % 3]];
        if ((a[1] - y) * (b[1] - y) > 0 || a[1] === b[1]) continue;
        const f = (y - a[1]) / (b[1] - a[1]);
        pts.push([a[0] + (b[0] - a[0]) * f, a[2] + (b[2] - a[2]) * f]);
      }
      if (pts.length >= 2) out.push([pts[0], pts[1]]);
    }
  }
  return out;
}

/** Hvor langt (m) punktet (x, z) er fra skroget (fra nærmeste punkt i HULL; inne i båten: 0). */
export function hullDistance(b, x, z) {
  let d = Infinity;
  for (const p of HULL) {
    const [px, pz] = onBoat(b, p);
    d = Math.min(d, Math.hypot(x - px, z - pz));
  }
  const [hx, hz] = onBoat(b, [0, 0]);
  return Math.hypot(x - hx, z - hz) < SEA_BOAT.BEAM / 2 ? 0 : d;
}

/**
 * Der man går i land: nærmeste punkt (fra roret) langs sidene, baugen og akterenden, inntil ASHORE m ut fra skroget, der man kan stå –
 * ground(x, z) gir gulvhøyden der (kai eller brygge), eller null (vann). Returnerer { x, z, y } eller null.
 */
export function shoreSpot(b, ground) {
  const [hx, hz] = onBoat(b, SEA_BOAT.HELM);
  let best = null;
  const tries = [];
  for (let out = 0.4; out <= SEA_BOAT.ASHORE; out += 0.3) {
    for (let a = -3; a <= 3; a += 0.75) for (const side of [1, -1]) tries.push([side * (SEA_BOAT.BEAM / 2 + out), a]);
    tries.push([0, SEA_BOAT.LENGTH / 2 + out], [0, -SEA_BOAT.LENGTH / 2 - out]);
  }
  for (const p of tries) {
    const [x, z] = onBoat(b, p);
    const y = ground(x, z);
    if (y == null) continue;
    const d = Math.hypot(x - hx, z - hz);
    if (!best || d < best.d) best = { x, z, y, d };
  }
  return best && { x: best.x, z: best.z, y: best.y };
}
