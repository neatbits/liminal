// Basketkurven på stolpe (hoopstand, core/object-catalog-props.js) for ballene man kaster (view3d/ball-carry.js): platen, ringen
// og stolpen som enkle former for fysikken (world/ball-physics.js), og om en ball gikk ned gjennom ringen. Målt fra modellen
// (models/basketball_hoop.glb etter scale), i meter fra midten av fotavtrykket med forsiden mot +z. Ren logikk.
import { FACING } from './object-pose.js';

export const HOOP = Object.freeze({
  RIM: { y: 3.03, z: 0.54, r: 0.33, tube: 0.022, beads: 18 }, // ringen: midten, radius og røret (perler rundt)
  BOARD: { y: 3.525, z: -0.05, half: [0.96, 0.525, 0.06] }, // platen bak ringen
  POLE: { z: -0.74, half: [0.08, 1.5, 0.08] }, // stolpen fra gulvet
});

/** Fra kurvens egne mål (u til høyre, v framover) til rommet, etter pose { x, y, z, rot }. */
function place(pose, u, v) {
  const [fx, fz] = FACING[pose.rot & 3];
  const [rx, rz] = [fz, -fx]; // modellens +x (rot 0: +x)
  return [pose.x + rx * u + fx * v, pose.z + rz * u + fz * v];
}

/**
 * Formene for fysikken: { boxes: [{ at: [x, y, z], half: [hx, hy, hz] }], beads: [{ at, r }], rim: { at, r } }. Boksene er
 * dreid med kurven (bredde og dybde bytter plass ved rot 1 og 3).
 */
export function hoopShapes(pose) {
  const across = (pose.rot & 1) === 1;
  const box = ({ y, z, half: [hx, hy, hz] }) => {
    const [x, zz] = place(pose, 0, z);
    return { at: [x, pose.y + y, zz], half: across ? [hz, hy, hx] : [hx, hy, hz] };
  };
  const { y, z, r, tube, beads } = HOOP.RIM;
  const ring = [];
  for (let k = 0; k < beads; k++) {
    const a = (k / beads) * Math.PI * 2;
    const [bx, bz] = place(pose, Math.cos(a) * r, z + Math.sin(a) * r);
    ring.push({ at: [bx, pose.y + y, bz], r: tube });
  }
  const [cx, cz] = place(pose, 0, z);
  return {
    boxes: [box(HOOP.BOARD), box({ ...HOOP.POLE, y: HOOP.POLE.half[1] })],
    beads: ring,
    rim: { at: [cx, pose.y + y, cz], r },
  };
}

/** Gikk ballen (midten fra prev til cur, { x, y, z }) ned gjennom ringen { at, r }? Ballens radius ball må gå klar av røret. */
export function throughRim(prev, cur, rim, ball = 0.12) {
  const [x, y, z] = rim.at;
  if (!(prev.y >= y && cur.y < y)) return false;
  const k = (prev.y - y) / (prev.y - cur.y || 1);
  const [px, pz] = [prev.x + (cur.x - prev.x) * k, prev.z + (cur.z - prev.z) * k];
  return Math.hypot(px - x, pz - z) < rim.r - ball * 0.5;
}
