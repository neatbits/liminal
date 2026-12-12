// Bevegelsen til endene og lekebåten i Pool Day (world/duck-loop.js): punkter langs sklien og båndet, vannet som renner over kanten ned
// i sklien, båten med roret, og hvordan de dreier. Ren logikk.

/**
 * Lekebåten (Pool Day: kontrollbordet, view3d/toy-boat.js): en «and» som følger samme rundgang – sklien, båndet, fallet – men som styres
 * med roret (helm: { throttle, steer }, −1..1) når noen har kontrollen; ellers flyter den med de andre. Fart (m/s), bakover, sving
 * (rad/s ved full fart), hvor fort den når farten, og halv lengde.
 */
export const BOAT = Object.freeze({ SPEED: 0.9, BACK: 0.35, TURN: 2.2, ACCEL: 1.6, R: 0.2, FERRY: 1 }); // FERRY: så nær en and båten må være når den går inn i sklien

/**
 * Vannet som renner over kanten ut av det øvre bassenget og ned i sklien: synker jevnt over DROP meter til en tynn hinne (FILM), som
 * smalner av til ingenting over TAIL meter til (world/pool-day-parts.js; STEP: avstanden mellom radene der).
 */
export const SPILL = Object.freeze({ DROP: 1, FILM: 0.03, TAIL: 0.3, STEP: 0.08 });

/** Vanndybden over rennebunnen u meter etter kanten (u ≤ 0: i bassenget, full dybde h0). Samme flate for vannet og endene. */
export function spillDepth(u, h0) {
  if (u <= 0) return h0;
  const k = Math.min(1, u / SPILL.DROP);
  return SPILL.FILM + (h0 - SPILL.FILM) * (1 - k * k * (3 - 2 * k));
}

/** Punktet s meter langs en polylinje av [x, y, z]: { x, y, z, dx, dz } (retningen vannrett). */
export function along(line, lengths, s) {
  let k = 1;
  while (k < line.length - 1 && s > lengths[k]) k++;
  const [a, b] = [line[k - 1], line[k]];
  const span = lengths[k] - lengths[k - 1] || 1;
  const t = Math.min(1, Math.max(0, (s - lengths[k - 1]) / span));
  const h = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1;
  return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, z: a[2] + (b[2] - a[2]) * t, dx: (b[0] - a[0]) / h, dz: (b[2] - a[2]) / h };
}

export const cumulative = (line) => line.reduce((out, p, k) => [...out, k ? out[k - 1] + Math.hypot(p[0] - line[k - 1][0], p[1] - line[k - 1][1], p[2] - line[k - 1][2]) : 0], []);

/** Båten med roret: svinger (bedre med fart), gasser opp mot ønsket fart langs baugen, og glir lite sidelengs. Dønningene (sx, sz) tar den med. */
export function steerBoat(d, helm, dt, sx, sz) {
  const { throttle = 0, steer = 0 } = helm;
  const speed = Math.hypot(d.vx, d.vz);
  d.yaw += steer * BOAT.TURN * dt * (0.35 + 0.65 * Math.min(1, speed / BOAT.SPEED));
  const [hx, hz] = [Math.sin(d.yaw), Math.cos(d.yaw)];
  const want = throttle * (throttle > 0 ? BOAT.SPEED : BOAT.BACK);
  const fwd = d.vx * hx + d.vz * hz; // farten langs baugen
  const a = fwd + (want - fwd) * Math.min(1, dt * BOAT.ACCEL);
  // Sidelengs glir den mot dønningenes fart (sx, sz), ikke mer: den driver med bølgene, men farten hoper seg ikke opp.
  const k = Math.min(1, dt * 3);
  const [lx, lz] = [d.vx - hx * fwd, d.vz - hz * fwd];
  d.vx = hx * a + lx + (sx - lx) * k;
  d.vz = hz * a + lz + (sz - lz) * k;
}

/** Dreier vinkelen a mot b, høyst step radianer. */
export function turn(a, b, step) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + Math.max(-step, Math.min(step, d));
}
